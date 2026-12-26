import { BAY, BAYS, centre, exits, headingOf, Lot, roomy, SCENES, SPOTS, START, STORE, tileAt, TRAILERS, WARDROBE } from '../world/Lot'
import type { Bill, Point, Thing } from '../world/Lot'
import { angle, fits, RING, Trailer } from './Tow'
import { Traffic } from './Traffic'
import { CAPACITY, TUNING, Vehicle } from './Vehicle'
import type { DriveInput } from './Vehicle'

export type JobKind = 'costumes' | 'props' | 'tow'
export type ShiftId = 'first' | 'props' | 'golden' | 'night' | 'snow'
/** light: seconds of green, then seconds of red, over and over. */
export interface ShiftDef { id: ShiftId; name: string; jobs: JobKind[]; traffic: number; light: [number, number]; seed: number; par: number }
/** par: the bot's time (s), checked by tests/sim.test.mjs. Beat it for the second star. */
export const SHIFTS: ShiftDef[] = [
  { id: 'first', name: 'First Take', jobs: ['costumes'], traffic: 2, light: [22, 6], seed: 11, par: 108 },
  { id: 'props', name: 'Props Dept', jobs: ['props', 'costumes'], traffic: 3, light: [20, 7], seed: 23, par: 265 },
  { id: 'golden', name: 'Golden Hour', jobs: ['tow', 'props', 'tow'], traffic: 4, light: [18, 7], seed: 35, par: 266 },
  { id: 'night', name: 'Night Shoot', jobs: ['costumes', 'tow', 'props'], traffic: 5, light: [17, 8], seed: 61, par: 455 },
  { id: 'snow', name: 'Snow Scene', jobs: ['props', 'tow', 'costumes', 'tow'], traffic: 6, light: [16, 8], seed: 3, par: 430 },
]
export const KNOCK_SPEED = 4 // a hit harder than this (m/s) loses what you are carrying
export const QUIET = 2.5 // the fastest (m/s) that can't be heard while the red light is on
export const WARN = 3 // seconds of warning before the red light
export const RETAKE = 10 // seconds a ruined take costs
const GRACE = 1 // seconds before anything else can be lost
const LAND = 0.9 // seconds a dropped thing spends in the air
const FAR_APART = 50 // metres between one costume and the next
export const starsFor = (def: ShiftDef, time: number, spoilt: number) => [true, time <= def.par, spoilt === 0]
/** The red light at `time`: whether it is on, about to be, and the seconds until it changes. */
export function lightAt([green, red]: ShiftDef['light'], time: number) {
  const t = time % (green + red), on = t >= green
  return { on, warn: !on && t >= green - WARN, left: (on ? green + red : green) - t }
}

/** What you pay for hitting, how much (£), and why. */
export const BILLS: Record<Bill, { cost: number; why: string }> = {
  cone: { cost: 5, why: 'That was a cone' },
  flat: { cost: 100, why: 'That was the scenery' },
  light: { cost: 250, why: 'That was a studio light' },
  camera: { cost: 400, why: 'That was a camera' },
  trailer: { cost: 500, why: 'You owe the star' },
}

/** Something to carry. look: which costume it is, or for a prop the set it is for (0 to 4). */
export interface Item { kind: 'costume' | 'prop'; look: number }
/** An item lying about. from: where it was thrown from. */
export interface Loose extends Point { id: number; age: number; item: Item; from?: Point }
export type TargetKind = 'item' | 'wardrobe' | 'store' | 'scene' | 'trailer' | 'spot'
export interface ShiftEvent {
  type: 'job' | 'pickup' | 'full' | 'load' | 'loaded' | 'drop' | 'knock' | 'bill' | 'bump' | 'honk' | 'nose' | 'hitch' | 'adrift' | 'leave' | 'warn' | 'rolling' | 'cut' | 'ruined' | 'done'
  at: Point; power?: number; loose?: Loose; item?: Item; bill?: Bill; stop?: number; trailer?: Trailer
}

const random = (seed: number) => () => { // mulberry32
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
}
const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
/** Places a costume could have blown to: anywhere with room round it, out of the way of the bays. */
const PLACES = roomy.map(centre).filter(p => BAYS.every(b => far(b, p) > 11))
/** Where five costumes lie: always the same for a shift, and always a proper drive from the last one and to wardrobe. */
export function costumeList(seed: number): Point[] {
  const next = random(seed), list: Point[] = []
  let last: Point = WARDROBE.bay
  for (let i = 0; i < CAPACITY; i++) {
    const choice = PLACES.filter(p => far(p, last) >= FAR_APART && far(p, last) < 150 && list.every(q => far(p, q) > 25) && (i < CAPACITY - 1 || far(p, WARDROBE.bay) >= FAR_APART))
    list.push(last = choice[Math.floor(next() * choice.length)])
  }
  return list
}
/** The five sets, in the order their props are loaded: the last one on is the first one off. */
export function propList(seed: number): number[] {
  const next = random(seed * 7 + 1), left = SCENES.map((_, i) => i), list: number[] = []
  while (left.length) list.push(...left.splice(Math.floor(next() * left.length), 1))
  return list
}

/** One shift: the whole game without any drawing. */
export class Shift {
  readonly def: ShiftDef
  readonly lot: Lot
  readonly vehicle = new Vehicle()
  readonly traffic: Traffic
  readonly trailers = TRAILERS.map((h, i) => new Trailer(i, h))
  events: ShiftEvent[] = []
  time = 0
  running = false
  done = false
  /** Index of the job being done. */
  job = 0
  /** Standing in a bay while things are loaded or unloaded: the truck can't be driven. */
  busy = false
  /** On the truck, from the bottom up. The last is the first to come off, or to be lost. */
  stack: Item[] = []
  /** The costume to collect next. */
  costume?: Loose
  dropped: Loose[] = []
  /** The trailer for this job. */
  trailer?: Trailer
  /** Things thrown off by hard hits, and trailers that broke loose. */
  lost = 0
  /** Ruined takes. */
  takes = 0
  /** How much the microphones have picked up, 0 to 1. At 1 the take is ruined. */
  noise = 0
  /** How many of each thing you have hit and have to pay for. */
  readonly hits: Record<Bill, number> = { cone: 0, flat: 0, light: 0, camera: 0, trailer: 0 }
  private costumes: Point[] = []
  private props: number[] = []
  private left = 0 // trailers delivered so far
  private grace = 0
  private wait = 0
  private toppled = 0
  private told = false
  private ids = 0
  private lit = ''
  private spoiled = false
  /** The light's own clock: a retake's penalty doesn't move it on. */
  private reel = 0

  constructor(def: ShiftDef) {
    this.def = def
    this.lot = new Lot(def.id === 'snow')
    this.traffic = new Traffic(def.traffic)
    this.vehicle.reset(START.x, START.z, START.yaw)
    this.begin()
  }
  get kind(): JobKind { return this.def.jobs[Math.min(this.job, this.def.jobs.length - 1)] }
  get onboard() { return this.stack.length }
  get towing() { return this.trailer?.state === 'towed' }
  get light() { return lightAt(this.def.light, this.reel) }
  /** Everything you have to pay (£). */
  get owed() { return (Object.keys(BILLS) as Bill[]).reduce((sum, b) => sum + this.hits[b] * BILLS[b].cost, 0) }
  get spot() { return SPOTS[this.left % SPOTS.length] }
  /** Where the arrow points: something dropped first, then whatever the job needs next. */
  get target(): Point & { kind: TargetKind; stop?: number } {
    const p = this.dropped[0] ?? this.costume, top = this.stack[this.stack.length - 1]
    if (p) return { x: p.x, z: p.z, kind: 'item' }
    if (this.kind === 'costumes') return { ...WARDROBE.bay, kind: 'wardrobe' }
    if (this.kind === 'props') return top && !this.props.length ? { ...SCENES[top.look].bay, kind: 'scene', stop: top.look } : { ...STORE.bay, kind: 'store' }
    return this.trailer && !this.towing ? { ...this.trailer.ring, kind: 'trailer' } : { x: this.spot.x, z: this.spot.z, kind: 'spot' }
  }
  private emit(type: ShiftEvent['type'], more: Partial<ShiftEvent> = {}) { this.events.push({ type, at: { x: this.vehicle.position.x, z: this.vehicle.position.z }, ...more }) }
  private carry() { this.vehicle.setBoxes(this.stack.length) }

  /** Sets up the current job. */
  private begin() {
    const seed = this.def.seed + this.job * 101
    this.trailer = undefined; this.told = false; this.wait = 0
    if (this.kind === 'costumes') { this.costumes = costumeList(seed); this.next() }
    else if (this.kind === 'props') this.props = propList(seed)
    else this.trailer = this.trailers[(this.def.seed + this.left) % this.trailers.length]
  }
  private finish() {
    this.job++
    this.done = this.job === this.def.jobs.length
    if (!this.done) this.begin()
    this.emit(this.done ? 'done' : 'job')
  }
  private next() {
    const p = this.costumes.shift()
    if (p) this.costume = { ...p, id: ++this.ids, age: 0, item: { kind: 'costume', look: CAPACITY - 1 - this.costumes.length } }
  }
  /** Standing within `r` of a place. */
  private at(p: Point, r: number, slow = 1.3) { return far(this.vehicle.position, p) < r && this.vehicle.speed < slow }

  step(dt: number, input: DriveInput, horn = false) {
    const v = this.vehicle, { lot, traffic } = this
    if (this.busy || this.done) input = { steer: 0, throttle: 0, brake: 0, handbrake: 1 }
    else if (input.throttle || input.brake) this.running = true
    if (this.running && !this.done) { this.time += dt; this.reel += dt }
    lot.movers = [...traffic.movers.map(m => m.wall), ...this.trailers.flatMap(p => p.solid ? p.walls : [])]
    v.step(dt, input, lot)
    const towed = this.towing ? this.trailer!.tow(v, dt, lot) : undefined
    if (towed) v.velocity.multiplyScalar(1 - 0.2 * dt) // the weight of the trailer
    traffic.step(dt, v, this.trailers.flatMap(p => p.state !== 'home' ? p.walls : []), this.light.on)
    for (const p of this.trailers) p.step(dt)
    for (const m of traffic.honks) this.emit('honk', { at: { x: m.x, z: m.z } })
    this.toppled = v.up.y < 0.4 ? this.toppled + dt : 0
    if (this.toppled > 1.5 || !Number.isFinite(v.position.x)) this.recover()
    this.grace -= dt
    for (const b of [this.costume, ...this.dropped]) if (b) b.age += dt
    if (this.done) return

    const { wall, bump, post } = v.events, felled = [...v.events.felled, ...towed?.felled ?? []] as Thing[]
    for (const p of felled) this.charge(p.kind, p)
    if (wall > 1) {
      this.emit('bump', { power: wall })
      for (const m of traffic.movers) if (far(m, v.position) < 8) m.leanSpeed += wall * 0.12
    } else if (post > 1 && !felled.length) this.emit('bump', { power: post })
    else if (bump > 0.8) this.emit('bump', { power: bump * 0.5 })
    if (towed) {
      if (towed.hit > 1) this.emit('bump', { power: towed.hit })
      if (towed.hit > KNOCK_SPEED || wall > KNOCK_SPEED) this.adrift(towed.hit > KNOCK_SPEED)
    } else if (wall > KNOCK_SPEED || felled.some(p => !p.soft)) this.knock()

    this.listen(dt, horn, felled.length > 0 || wall > 1)
    this.collect()
    if (this.kind === 'costumes') this.stow(dt)
    else if (this.kind === 'props') this.deliver(dt)
    else this.pull(dt)
  }

  /** The red light, and what the microphones pick up while it is on: speed, the horn and crashes. */
  private listen(dt: number, horn: boolean, crash: boolean) {
    const { on, warn } = this.light, lit = on ? 'rolling' : warn ? 'warn' : 'cut'
    if (lit !== this.lit) { if (this.lit || lit !== 'cut') this.emit(lit); this.lit = lit }
    if (!on) { this.noise = 0; this.spoiled = false; return }
    const over = this.vehicle.speed - QUIET, rate = (over > 0 ? 0.2 + over * 0.1 : 0) + (horn ? 0.6 : 0)
    this.noise = Math.max(0, Math.min(1, this.noise + (rate ? rate * dt : -0.35 * dt) + (crash ? 0.35 : 0)))
    if (this.noise === 1 && !this.spoiled) { this.spoiled = true; this.takes++; this.time += RETAKE; this.emit('ruined') }
  }

  /** At wardrobe with all five: they go back on the rail one at a time. */
  private stow(dt: number) {
    if (!this.busy && this.onboard === CAPACITY && this.at(WARDROBE.bay, BAY)) { this.busy = true; this.wait = 0.5 }
    if (!this.busy || (this.wait -= dt) > 0) return
    this.wait = 0.55
    const item = this.stack.pop()!
    this.carry(); this.emit('drop', { item })
    if (!this.onboard) { this.busy = false; this.finish() }
  }
  /** At the prop store the truck is filled; at each set the top prop comes off. */
  private deliver(dt: number) {
    if (this.props.length) {
      if (!this.busy && this.at(STORE.bay, BAY)) { this.busy = true; this.wait = 0.5 }
      if (!this.busy || (this.wait -= dt) > 0) return
      this.wait = 0.5
      const item: Item = { kind: 'prop', look: this.props.shift()! }
      this.stack.push(item); this.carry(); this.emit('load', { item })
      if (!this.props.length) { this.busy = false; this.wait = 0; this.emit('loaded') }
      return
    }
    const top = this.stack[this.onboard - 1]
    this.wait = top && this.at(SCENES[top.look].bay, BAY, 1.5) ? this.wait + dt : 0
    if (this.wait < 0.4) return
    this.wait = 0; this.stack.pop(); this.carry()
    this.emit('drop', { item: top, stop: top.look })
    if (!this.onboard && !this.dropped.length) this.finish()
  }
  /** Hitching up, and letting go by the red carpet. */
  private pull(dt: number) {
    const p = this.trailer!, v = this.vehicle
    if (p.state === 'parked') {
      const here = this.at(p.ring, RING), faces = p.faces(v)
      if (here && !faces) { if (!this.told) this.emit('nose'); this.told = true } else if (far(v.position, p.ring) > RING * 2) this.told = false
      this.wait = here && faces ? this.wait + dt : 0
      if (this.wait > 0.35) { this.wait = 0; p.hitch(v); this.emit('hitch', { trailer: p }) }
    } else if (p.state === 'towed') {
      this.wait = this.at(this.spot, BAY) ? this.wait + dt : 0
      if (this.wait < 0.4) return
      p.park(this.spot.park); this.left++
      this.emit('leave', { trailer: p }); this.finish()
    }
  }
  private collect() {
    const v = this.vehicle, f = v.forward
    for (const b of [...this.dropped, this.costume]) {
      if (!b || b.from && b.age < LAND || this.onboard === CAPACITY || this.busy) continue
      const dx = b.x - v.position.x, dz = b.z - v.position.z
      if (Math.abs(dx * f.x + dz * f.z) > TUNING.halfLength + 0.9 || Math.abs(dx * f.z - dz * f.x) > TUNING.halfWidth + 0.9) continue
      if (b === this.costume) this.costume = undefined; else this.dropped.splice(this.dropped.indexOf(b), 1)
      this.stack.push(b.item); this.carry(); this.emit('pickup', { loose: b, item: b.item })
      if (this.kind !== 'costumes') continue
      if (!this.costume) this.next()
      if (this.onboard === CAPACITY) this.emit('full')
    }
  }
  private charge(bill: Bill, { x, z }: Point) { this.hits[bill]++; this.emit('bill', { bill, at: { x, z } }) }
  /** Throws the top item on to a clear spot near by, away from the truck and from anything else lying about. */
  private knock() {
    if (this.grace > 0 || !this.onboard || this.busy) return
    const { x, z } = this.vehicle.position
    const spot = this.lot.clearNear(x, z, 7, p => ![this.costume, ...this.dropped].some(b => b && far(b, p) < 3))
    const loose: Loose = { ...spot, id: ++this.ids, age: 0, from: { x, z }, item: this.stack.pop()! }
    this.dropped.push(loose); this.carry()
    this.grace = GRACE; this.lost++
    this.emit('knock', { loose, item: loose.item })
  }
  /** The tow bar breaks. theirs: it was the trailer that hit something, not the truck. */
  private adrift(theirs: boolean) {
    if (this.grace > 0) return
    const p = this.trailer!
    this.grace = GRACE; this.lost++
    if (theirs) this.charge('trailer', p)
    p.breakLoose(this.vehicle, this.lot); this.emit('adrift', { trailer: p, bill: theirs ? 'trailer' : undefined })
  }
  /** Puts the truck back in the middle of the nearest clear spot, facing a way it can go, with its trailer straight behind it. */
  recover() {
    const v = this.vehicle, x = Number.isFinite(v.position.x) ? v.position.x : START.x, z = Number.isFinite(v.position.z) ? v.position.z : START.z, yaw = v.yaw || 0
    let ways: number[] = []
    const turn = (a: number) => Math.abs(angle(a - yaw)), p = this.lot.clearNear(x, z, 0, q => {
      const list = exits(tileAt(q.x, q.z)).map(headingOf).filter(a => !this.towing || fits({ x: q.x - Math.sin(a) * 9.1, z: q.z - Math.cos(a) * 9.1, yaw: a }, this.lot.walls))
      if (list.length) ways = list
      return list.length > 0
    })
    v.reset(p.x, p.z, ways.reduce((a, b) => turn(b) < turn(a) ? b : a, ways[0] ?? START.yaw))
    if (this.towing) this.trailer!.line(v)
    this.toppled = 0
  }
}
