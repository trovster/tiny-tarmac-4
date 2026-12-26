import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { modules } from './harness.mjs'

const { server, result: [{ Vehicle, apart }, L, S, T, { Traffic }, { Bot }, { stickDrive }, Storage, { unlocked }, { Truck }] } =
  await modules(['game/Vehicle', 'world/Lot', 'game/Shift', 'game/Tow', 'game/Traffic', 'game/Bot', 'game/Input', 'game/Storage', 'ui/UI', 'models'])
after(() => server.close())
const DT = 1 / 120, idle = { steer: 0, throttle: 0, brake: 0, handbrake: 0 }
const open = { surfaceAt: () => ({ grip: 1, drag: 1 }), heightAt: () => 0, postsNear: () => [], wallsNear: () => [] }
function truck(boxes = 0, speed = 0) {
  const v = new Vehicle(); v.setBoxes(boxes); v.reset(0, 0, 0); drive(v, 1)
  while (v.speed < speed) v.step(DT, { ...idle, throttle: 1 }, open)
  return v
}
function drive(v, seconds, input = idle, world = open, each) {
  for (let t = 0; t < seconds; t += DT) { v.step(DT, { ...idle, ...(typeof input === 'function' ? input(t) : input) }, world); each?.(v) }
}
/** A swerve: hard one way, then hard the other. */
const flick = t => ({ steer: t < 0.7 ? 1 : t < 1.4 ? -1 : 0, throttle: 1 })
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), name = p => `${p.x.toFixed(0)},${p.z.toFixed(0)}`
/** A shift of these jobs and nothing else, with no traffic and, unless asked for, no red light. */
const shift = (jobs, more = {}) => new S.Shift({ id: 'first', name: '', jobs, traffic: 0, light: [1e9, 6], seed: 11, par: 99, ...more })
const place = (s, p, yaw = 0) => { s.vehicle.reset(p.x, p.z, yaw); s.step(DT, idle) }
const wait = (s, seconds, input = idle, each) => { for (let t = 0; t < seconds; t += DT) { s.step(DT, { ...idle, ...input }); each?.(s) } }
const kinds = s => s.events.splice(0).map(e => e.type)
/** Hitched up to a trailer, out on the open road, heading east. */
function towing(more) {
  const s = shift(['tow'], more), p = s.trailer
  place(s, p.ring, p.yaw); wait(s, 0.6); assert(s.towing, 'hitched up')
  s.vehicle.reset(150, 60, Math.PI / 2); p.line(s.vehicle)
  return s
}

test('lot: the map is closed in, has no dead ends, and nothing is out of reach', () => {
  assert(L.MAP.every(r => r.length === L.COLS))
  for (const [c, r] of L.tiles) assert(c > 0 && r > 0 && c < L.COLS - 1 && r < L.ROWS - 1, 'open at the edge')
  const inside = ([c, r]) => r === 11 && c >= 17 && c <= 20 // the trailer sheds
  const free = L.tiles.filter(t => L.exits(t).length && !inside(t)), seen = new Set([L.tileAt(L.START.x, L.START.z).join()]), queue = [L.tileAt(L.START.x, L.START.z)]
  while (queue.length) { const t = queue.pop(); for (const d of L.exits(t)) { const n = [t[0] + L.DIRS[d][0], t[1] + L.DIRS[d][1]]; if (!seen.has(n.join())) { seen.add(n.join()); queue.push(n) } } }
  for (const t of free) assert(seen.has(t.join()), `can't get to ${t}`)
  for (const t of free.filter(t => L.at(...t) === '.')) assert(L.exits(t).length > 1, `dead end at ${t}`)
})
test('lot: every bay has room for the truck, and there is a way between any two of them', () => {
  for (const a of L.BAYS) {
    assert(L.room(a, a) > 3.4, `too tight at ${name(a)}`)
    for (const b of L.BAYS) for (const d of L.exits(L.tileAt(a.x, a.z))) assert(L.route(L.tileAt(a.x, a.z), L.tileAt(b.x, b.z), d), `${name(a)} to ${name(b)}`)
  }
})
test('lot: lights, flats, cameras and cones stand clear of walls, bays and each other', () => {
  const { things } = new L.Lot()
  assert(things.filter(t => t.kind === 'light').length > 25)
  for (const [i, t] of things.entries()) {
    assert(L.room(t, t) > 0, `a ${t.kind} in a wall at ${name(t)}`)
    for (const b of L.BAYS) assert(far(t, b) > L.BAY, `a ${t.kind} in the bay at ${name(b)}`)
    for (const o of things.slice(i + 1)) assert(far(t, o) > 1, `two things at ${name(t)}`)
  }
})
test('costumes: five for every shift, spread out, always in the same reachable places', () => {
  for (let seed = 1; seed < 60; seed++) {
    const list = S.costumeList(seed); assert.equal(list.length, 5); assert.deepEqual(S.costumeList(seed), list)
    list.forEach((p, i) => { assert(L.room(p, p) > 3.4, name(p)); assert(far(p, i ? list[i - 1] : L.WARDROBE.bay) >= 50); for (const b of L.BAYS) assert(far(p, b) > 11) })
  }
  assert.deepEqual([...S.propList(5)].sort(), [0, 1, 2, 3, 4])
})
test('surfaces: grass and dirt are slower than the paving, and snow takes grip from both', () => {
  const dry = new L.Lot(), snow = new L.Lot(true), of = c => L.centre(L.tiles.find(t => L.at(...t) === c)), grass = of(','), dirt = of('d'), hard = L.START
  assert(dry.surfaceAt(grass.x, grass.z).drag > dry.surfaceAt(hard.x, hard.z).drag * 4)
  assert(dry.surfaceAt(dirt.x, dirt.z).drag > dry.surfaceAt(hard.x, hard.z).drag * 2)
  for (const p of [grass, hard]) assert(snow.surfaceAt(p.x, p.z).grip < dry.surfaceAt(p.x, p.z).grip * 0.8)
})

test('truck: settles level and still', () => {
  for (const n of [0, 5]) { const v = truck(n); drive(v, 3); assert(v.up.y > 0.999); assert(v.speed < 0.02); assert.equal(v.grounded, 4) }
})
test('truck: steering right turns to the driver\'s right', () => {
  const v = truck(0, 5); drive(v, 1, { steer: 1 }) // heading south, so right is west
  assert(v.position.x < -0.5, String(v.position.x))
})
test('truck: bumps into round things with its nose, not only with its tail', () => {
  const v = truck(), wall = { x0: 0, z0: 14, x1: 0, z1: 14, r: 3 }; let hit = 0
  for (let t = 0; t < 4; t += DT) { v.step(DT, { ...idle, throttle: 1 }, { ...open, wallsNear: () => [wall] }); hit = Math.max(hit, v.events.wall) }
  assert(hit > 2); assert(v.position.z < 14 - 3 - 3.4, `the nose is ${(v.position.z + 3.75 - 11).toFixed(1)} m inside it`)
})
test('truck: a full load leans further, and neither ever topples', () => {
  const peak = n => { const v = truck(n, 10); let most = 0; drive(v, 4, flick, open, v => { most = Math.max(most, Math.abs(v.lean)); assert(v.up.y > 0.9) }); return most }
  const empty = peak(0), full = peak(5)
  assert(empty > 0.1 && full > empty * 1.2, `${empty} / ${full}`)
})
test('wheels: nothing shows through the bed, however hard the truck rocks', () => {
  const model = new Truck(), ray = new Raycaster(), down = new Vector3(), at = new Vector3()
  /** Looks straight down on an empty bed: the first thing to be seen has to be the planks. */
  const check = (v, what) => {
    model.update(v, 1, DT, [], 0); model.root.updateMatrixWorld(true)
    const bed = model.root.children[1]
    for (let x = -1.3; x <= 1.31; x += 0.2) for (const z of [-3.4, -2.7, -2.45, -2.2, -1.95, -1.7, -0.6, 0.6, 1.3]) {
      bed.localToWorld(at.set(x, 2.5, z)); down.set(0, -1, 0).transformDirection(bed.matrixWorld)
      ray.set(at, down)
      const [hit] = ray.intersectObject(model.root).filter(h => h.object.visible)
      assert(hit.object.parent === bed && Math.abs(bed.worldToLocal(hit.point).y - 1.12) < 0.02, `${what}: something shows through the bed at ${x.toFixed(2)}, ${z}`)
    }
  }
  for (const n of [0, 5]) {
    const v = truck(n, 12); let k = 0
    check(v, 'level')
    drive(v, 4, flick, open, v => { if (k++ % 6 === 0) check(v, `${n} boxes, lean ${v.lean.toFixed(2)}`) })
  }
})

test('costumes: only the one the arrow points at is there, and the fifth sends you to wardrobe', () => {
  const s = shift(['costumes']), ids = []
  for (let i = 0; i < 5; i++) { assert.equal(s.target.kind, 'item'); ids.push(s.costume.id); place(s, s.target); assert.equal(s.onboard, i + 1) }
  assert.equal(new Set(ids).size, 5); assert.equal(s.costume, undefined); assert.equal(s.target.kind, 'wardrobe')
  assert(kinds(s).includes('full'))
  place(s, L.WARDROBE.bay); wait(s, 4)
  assert.equal(s.onboard, 0); assert(s.done); assert.equal(s.events.filter(e => e.type === 'drop').length, 5)
})
test('costumes: wardrobe waits for all five, and for the truck to stop', () => {
  const s = shift(['costumes'])
  for (let i = 0; i < 4; i++) place(s, s.target)
  const { costume } = s; place(s, L.WARDROBE.bay); wait(s, 2); assert.equal(s.onboard, 4)
  place(s, costume); s.vehicle.reset(L.WARDROBE.bay.x - 3, L.WARDROBE.bay.z, Math.PI / 2); s.vehicle.velocity.x = 6; wait(s, 0.3, { throttle: 1 }); assert(!s.busy)
})
test('props: the store fills the truck, and each crate only comes off at its own set, top one first', () => {
  const s = shift(['props'])
  assert.equal(s.target.kind, 'store'); place(s, L.STORE.bay); wait(s, 1); assert(s.busy)
  wait(s, 3); assert.equal(s.onboard, 5); assert(!s.busy)
  for (let left = 5; left; left--) {
    const { look } = s.stack.at(-1); assert.equal(s.target.stop, look)
    place(s, L.SCENES[(look + 1) % 5].bay); wait(s, 1); assert.equal(s.onboard, left, 'the wrong set takes nothing')
    place(s, L.SCENES[look].bay); wait(s, 1); assert.equal(s.onboard, left - 1)
  }
  assert(s.done)
})
test('props: a hard hit throws the top crate on to a clear spot, and the arrow points to it', () => {
  const s = shift(['props']); place(s, L.STORE.bay); wait(s, 4)
  const top = s.stack.at(-1); s.vehicle.reset(130, 110, 0); s.vehicle.reset(40, 110, Math.PI); s.vehicle.velocity.z = -11; wait(s, 0.8, { throttle: 1 })
  assert.equal(s.lost, 1); assert.equal(s.onboard, 4); assert.equal(s.dropped[0].item, top)
  const [d] = s.dropped; assert.deepEqual([s.target.kind, s.target.x, s.target.z], ['item', d.x, d.z]); assert(L.room(d, d) > 3.4)
  wait(s, 1.2); place(s, d); assert.equal(s.stack.at(-1), top); assert.equal(s.target.stop, top.look)
})

test('red light: green, then a warning, then red, over and over', () => {
  const at = t => S.lightAt([20, 6], t)
  assert.deepEqual(at(0), { on: false, warn: false, left: 20 })
  assert(at(17.5).warn && !at(17.5).on); assert(at(20.5).on && !at(20.5).warn); assert.equal(at(20.5).left, 5.5)
  assert(!at(26.5).on && !at(26.5).warn); assert(at(46.5).on)
})
/** A shift one second from the red light, with the truck on a long clear road, driving. */
function filming() {
  const s = shift(['costumes'], { light: [4, 8] }); s.vehicle.reset(30, 60, Math.PI / 2); s.running = true; wait(s, 3.9)
  return s
}
test('red light: standing still or creeping is quiet, and it warns first', () => {
  const s = filming(); const seen = kinds(s); assert(seen.includes('warn'))
  wait(s, 3); assert(kinds(s).includes('rolling')); assert.equal(s.takes, 0); assert.equal(s.noise, 0)
  for (let t = 0; t < 3; t += DT) s.step(DT, { ...idle, throttle: s.vehicle.speed < 2 ? 1 : 0 })
  assert(s.vehicle.speed > 1); assert.equal(s.takes, 0); assert.equal(s.noise, 0)
  wait(s, 3); assert(kinds(s).includes('cut'))
})
test('red light: driving through it ruins the take once, and costs time', () => {
  const s = filming(), before = () => s.time; wait(s, 0.2)
  const start = before(); wait(s, 5, { throttle: 1 })
  assert.equal(s.takes, 1); assert.equal(s.events.filter(e => e.type === 'ruined').length, 1)
  assert(Math.abs(s.time - start - 5 - S.RETAKE) < 0.1)
  wait(s, 4); assert.equal(s.noise, 0)
})
test('red light: the horn is heard too', () => {
  const s = filming(); wait(s, 0.2)
  for (let t = 0; t < 2; t += DT) s.step(DT, idle, true)
  assert.equal(s.takes, 1)
})

test('tow: the truck has to have its back to the trailer', () => {
  const s = shift(['tow']), p = s.trailer
  place(s, p.ring, p.yaw + Math.PI); wait(s, 1); assert.equal(p.state, 'parked'); assert.equal(kinds(s).filter(k => k === 'nose').length, 1, 'and it is told so once')
  place(s, p.ring, p.yaw); wait(s, 1); assert(s.towing); assert(kinds(s).includes('hitch')); assert.equal(s.target.kind, 'spot')
})
test('tow: the trailer comes out of its bay without a scratch, from every one and to either side', () => {
  for (const seed of [11, 12, 13, 14]) for (const steer of [-1, 0.0, 1]) {
    const s = shift(['tow'], { seed }), v = s.vehicle; place(s, s.trailer.ring, s.trailer.yaw); wait(s, 0.6)
    for (let t = 0; t < 1.6; t += DT) s.step(DT, { ...idle, throttle: v.speed < 4 ? 1 : 0, steer })
    assert(s.towing); assert.equal(s.hits.trailer, 0); assert(s.trailer.z > L.SHED.front - 1, s.trailer.z)
  }
})
test('tow: the trailer follows on a bar that never stretches, and never folds past the truck', () => {
  const s = towing(), v = s.vehicle, p = s.trailer
  for (let t = 0; t < 14; t += DT) {
    s.step(DT, { ...idle, throttle: v.speed < 6 ? 1 : 0, steer: Math.sin(t * 0.9) })
    if (!s.towing) break
    const h = T.hitchOf(v); assert(Math.abs(far(h, p) - T.BAR) < 0.05, far(h, p)); assert(Math.abs(T.angle(p.yaw - v.yaw)) < 1.5)
  }
})
test('tow: a trailer that hits something hard breaks loose, and can be hitched up again', () => {
  const s = towing(), p = s.trailer
  // Back the trailer into the studio's stage, hard.
  s.vehicle.reset(40, 52, 0); p.line(s.vehicle); s.vehicle.velocity.z = -10
  for (let t = 0; t < 6 && s.towing; t += DT) s.step(DT, { ...idle, brake: 1 })
  assert(!s.towing, 'the bar holds'); assert.equal(s.lost, 1)
  wait(s, 1.5); assert.equal(p.state, 'parked'); assert(T.fits(p, s.lot.walls)); assert.equal(s.target.kind, 'trailer')
  place(s, p.ring, p.yaw); wait(s, 0.6); assert(s.towing)
})
test('tow: let go by the red carpet, the trailer rolls on to it', () => {
  for (const [i, spot] of L.SPOTS.entries()) {
    const s = shift(['tow', 'tow']); s.left = i; const p = s.trailer
    place(s, p.ring, p.yaw); wait(s, 0.6); s.vehicle.reset(spot.x, spot.z, Math.PI); p.line(s.vehicle); wait(s, 0.6)
    assert(!s.towing); wait(s, 2)
    assert.equal(p.state, 'home'); assert(far(p, spot.park) < 0.1, name(p))
  }
})
test('tow: throwing the truck about never puts the truck or trailer out of the lot', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const s = towing({ seed }), v = s.vehicle, p = s.trailer; let k = seed * 7.3
    for (let t = 0; t < 40; t += DT) {
      if (Math.floor(t) !== Math.floor(t - DT)) k = Math.sin(k * 91.7) * 43.1
      s.step(DT, { ...idle, steer: Math.sin(k), throttle: k % 1 > -0.6 ? 1 : 0, brake: k % 1 > -0.6 ? 0 : 1 })
      assert(Number.isFinite(p.x + p.z + v.position.x), 'lost')
      assert(L.open(...L.tileAt(v.position.x, v.position.z)), `the truck is out at ${name(v.position)}`)
      if (p.state === 'parked' && t % 2 < DT) { place(s, p.ring, p.yaw); wait(s, 0.5) }
      if (p.state === 'home') break
    }
  }
})
test('bills: a cone is £5 and a flat £100, and neither costs you what you carry; a light or a camera does', () => {
  for (const [kind, cost, lost] of [['cone', 5, 0], ['flat', 100, 0], ['light', 250, 1], ['camera', 400, 1]]) {
    const s = shift(['costumes']); place(s, s.target)
    const clear = (t, [x, z]) => L.room({ x: t.x - x * 7, z: t.z - z * 7 }, t) > 0.8
    const t = s.lot.things.find(t => t.kind === kind && L.DIRS.some(d => clear(t, d))), [x, z] = L.DIRS.find(d => clear(t, d))
    s.lot.things.splice(0, Infinity, t) // on its own
    s.vehicle.reset(t.x - x * 7, t.z - z * 7, Math.atan2(x, z)); s.vehicle.velocity.set(x * 9, 0, z * 9)
    for (let k = 0; k < 1 && !t.down; k += DT) s.step(DT, idle)
    assert(t.down, kind); assert.equal(s.hits[kind], 1); assert.equal(s.owed, cost); assert.equal(s.lost, lost, kind)
  }
})
test('recovering puts the truck on clear ground, upright, with its trailer straight behind it', () => {
  const s = towing(); s.vehicle.rotation.setFromAxisAngle({ x: 0, y: 0, z: 1 }, 3); wait(s, 2.2)
  assert(s.vehicle.up.y > 0.9); assert(s.towing); assert(T.fits({ x: s.trailer.x, z: s.trailer.z, yaw: s.trailer.yaw }, s.lot.walls))
})
test('stars', () => {
  const [d] = S.SHIFTS
  assert.deepEqual(S.starsFor(d, d.par, 0), [true, true, true]); assert.deepEqual(S.starsFor(d, d.par + 1, 2), [true, false, false])
})
test('traffic: ten minutes at the busiest never jams or crashes', () => {
  const traffic = new Traffic(6), truck = new Vehicle(); truck.reset(170, 120, 0)
  let worst = 0, laps = traffic.movers.map(() => 0)
  for (let t = 0; t < 600; t += DT) {
    traffic.step(DT, truck)
    traffic.movers.forEach((m, i) => { laps[i] += m.v * DT / m.path.length; worst = Math.max(worst, m.blocked) })
    if (Math.floor(t * 4) !== Math.floor((t - DT) * 4)) for (const [i, a] of traffic.movers.entries()) for (const b of traffic.movers.slice(i + 1)) assert(apart(a.wall.x0, a.wall.z0, a.wall.x1, a.wall.z1, b.wall) - a.wall.r > -0.3, `${a.kind} and ${b.kind} touch at ${name(a)}`)
  }
  assert(worst < 25, `something waited ${worst.toFixed(0)} s`); assert(laps.every(n => n > 6), laps.map(n => n.toFixed(1)).join())
})
for (const def of S.SHIFTS) test(`the bot works ${def.name} in the par time without losing anything`, () => {
  const s = new S.Shift(def), bot = new Bot(s)
  while (!s.done && s.time < def.par * 2) s.step(DT, bot.input(DT))
  assert(s.done, 'not finished'); assert.equal(s.lost, 0); assert.equal(s.takes, 0); assert.equal(s.owed, 0)
  assert(s.time <= def.par && s.time > def.par * 0.9, `par ${def.par} but the bot took ${s.time.toFixed(1)}`)
})

test('thumbstick: turns the short way round to the heading, and backs up when pulled behind', () => {
  assert.equal(stickDrive(0.1, 0, 0).throttle, 0)
  assert(stickDrive(1, 0, 0).steer < 0); assert(stickDrive(1, 0, Math.PI).steer > 0)
  const ahead = stickDrive(0, 1, 0); assert.equal(ahead.throttle, 1); assert(Math.abs(ahead.steer) < 1e-6)
  const back = stickDrive(0, -1, 0); assert.equal(back.throttle, 0); assert.equal(back.brake, 1)
})

test('progress: finishing a shift opens the next, stars are kept, and unreadable data starts fresh', () => {
  const data = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) } })
  assert.deepEqual([0, 1, 2].map(unlocked), [true, false, false])
  Storage.saveBest('first', 100, [true, true, false])
  assert.deepEqual([0, 1, 2].map(unlocked), [true, true, false])
  assert.deepEqual(Storage.saveBest('first', 120, [true, false, true]), { best: { time: 100, stars: [true, true, true] }, record: false })
  for (const bad of ['{oops', '7', '{"time":"x"}', '[]']) { data.set('tt4:best:first', bad); assert.equal(Storage.loadBest('first'), null, bad); assert(!unlocked(1)) }
  globalThis.location = { search: '?unlock' }
  try { assert(S.SHIFTS.every((_, i) => unlocked(i))) } finally { delete globalThis.location }
  assert(!unlocked(1))
})
