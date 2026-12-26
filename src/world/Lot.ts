import { apart } from '../game/Vehicle'
import type { Ground, Post, Surface, Wall } from '../game/Vehicle'

/**
 * The back lot, one character per 10 m tile, north up: `.` road, `a` paving, `d` the dirt street of the western town, `,` grass,
 * `#` building or set (soundstages, facades, the star's pads), `x` outside the studio wall. The space set and the trailer sheds stand on open tiles: see WALLS.
 */
export const MAP = [
  'xxxxxxxxxxxxxxxxxxxxxxxxxx',
  'x........................x',
  'x.####.##.,,aaaaa,,.,##,.x',
  'x.ddddddd.,aaaaaaa,.,##,.x',
  'x.ddddddd.,aaaaaaa,.aaaa.x',
  'x.####.##.,,,,,,,,,.,,,,.x',
  'x........................x',
  'x.#####.aaa##aa##aaa.###.x',
  'x.#####.aaaaaaaaaaaa.###.x',
  'x.#####.aaaaaaaaaaaa.###.x',
  'x........................x',
  'x.####.###.##.aaaaaaaaaa.x',
  'x.####.###.##.aaaaaaaaaa.x',
  'x........................x',
  'x.###.####.###.####.####.x',
  'x.###.####.###.####.####.x',
  'x........................x',
  'xxxxxxxxxxxxxxxxxxxxxxxxxx',
]
export const TILE = 10
export const KERB = 3.5 // half the width of a carriageway (m); beyond it is pavement, on sides with a building or the fence
export const LANE = 1.75 // middle of the left-hand lane, from the centre line (m)
export const KERB_HEIGHT = 0.1
export const COLS = MAP[0].length, ROWS = MAP.length
export type Tile = readonly [col: number, row: number]
export interface Point { x: number; z: number }
export interface Pose extends Point { yaw: number }
/** East, south, west, north: turning right adds one. */
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const

export const at = (col: number, row: number) => MAP[row]?.[col] ?? 'x'
export const open = (col: number, row: number) => !'#x'.includes(at(col, row))
export const centre = ([col, row]: Tile): Point => ({ x: col * TILE, z: row * TILE })
export const tileAt = (x: number, z: number): Tile => [Math.round(x / TILE), Math.round(z / TILE)]
export const headingOf = (d: number) => Math.atan2(DIRS[d][0], DIRS[d][1])
/** Nearest compass direction to a heading (atan2(x, z)). */
export const dirOf = (yaw: number) => DIRS.reduce((best, [x, z], d) =>
  x * Math.sin(yaw) + z * Math.cos(yaw) > DIRS[best][0] * Math.sin(yaw) + DIRS[best][1] * Math.cos(yaw) ? d : best, 0)
export const tiles: Tile[] = MAP.flatMap((row, r) => [...row].flatMap((_, c) => open(c, r) ? [[c, r] as Tile] : []))

// Where things are.
export const START: Pose = { x: 120, z: 130, yaw: -Math.PI / 2 }
export const BAY = 4.6 // radius of a painted bay (m)
export interface Scene { name: string; colour: number; bay: Point; door: Point }
/** The five sets. Each has the colour and number of the labels on its props. */
export const SCENES: Scene[] = [
  { name: 'Western Town', colour: 0x2f7fc1, bay: { x: 40, z: 31 }, door: { x: 40, z: 25.2 } },
  { name: 'Space Set', colour: 0x3f9a4f, bay: { x: 140, z: 40.5 }, door: { x: 140, z: 32.6 } },
  { name: 'Haunted House', colour: 0x8a56b8, bay: { x: 210, z: 40.5 }, door: { x: 210, z: 35.2 } },
  { name: 'Stage 4', colour: 0xe5772e, bay: { x: 40, z: 100.5 }, door: { x: 40, z: 95.2 } },
  { name: 'Stage 5', colour: 0x1f9e96, bay: { x: 220, z: 100.5 }, door: { x: 220, z: 95.2 } },
]
export const STORE = { bay: { x: 30, z: 130.5 }, door: { x: 30, z: 125.2 } }
export const WARDROBE = { bay: { x: 80, z: 130.5 }, door: { x: 80, z: 125.2 } }
/** The flying saucer in the middle of the space set. */
export const SAUCER = { x: 140, z: 24, r: 8 }
export const SHED = { width: 12, back: 105.6, front: 112.5 }
/** The stars' trailers at home, nose to the south, each with the spot to stop at to hitch up. */
export const TRAILERS = [170, 182, 194, 206].map(x => ({ x, z: 110.2, ring: { x, z: 120 } }))
/** Where to leave a trailer, and where on the star's red carpet it then rolls to. */
export const SPOTS = [
  { x: 110, z: 80, park: { x: 115, z: 70, yaw: Math.PI / 2 } },
  { x: 160, z: 80, park: { x: 155, z: 70, yaw: -Math.PI / 2 } },
]
export const BAYS: Point[] = [STORE.bay, WARDROBE.bay, ...SCENES.map(s => s.bay), ...TRAILERS.map(t => t.ring), ...SPOTS]

/** Things parked about the place: solid, and drawn by Sets.ts. `w` runs along x and `d` along z before turning. */
export type ParkedKind = 'catering' | 'cars' | 'crane' | 'crates' | 'wagon' | 'hearse' | 'rover' | 'water'
export const PARKED: { kind: ParkedKind; x: number; z: number; yaw: number; length: number; r: number }[] = [
  { kind: 'catering', x: 135, z: 85, yaw: Math.PI / 2, length: 7, r: 1.3 },
  { kind: 'cars', x: 105, z: 85, yaw: 1.3, length: 4, r: 1 },
  { kind: 'crane', x: 175, z: 85, yaw: -1.2, length: 5, r: 1.2 },
  { kind: 'wagon', x: 65, z: 35, yaw: 1.2, length: 4, r: 1.1 },
  { kind: 'rover', x: 164, z: 24, yaw: 0.7, length: 3, r: 1.2 },
  { kind: 'hearse', x: 233, z: 24, yaw: 0.2, length: 5, r: 1 },
  { kind: 'crates', x: 225, z: 115, yaw: 0.3, length: 3, r: 1.3 },
  { kind: 'crates', x: 143, z: 111, yaw: 1.9, length: 3, r: 1.3 },
  { kind: 'water', x: 228, z: 45, yaw: 0, length: 2.4, r: 1.2 },
]
const bar = (x0: number, z0: number, x1: number, z1: number, r: number): Wall => ({ x0, z0, x1, z1, r })
const box = (x0: number, z0: number, x1: number, z1: number) => [bar(x0, z0, x1, z0, 0.05), bar(x1, z0, x1, z1, 0.05), bar(x1, z1, x0, z1, 0.05), bar(x0, z1, x0, z0, 0.05)]

function edges(): Wall[] {
  const walls: Wall[] = [], h = TILE / 2
  // Runs of closed tiles along each side of an open row (or column) become one long wall.
  for (const [across, length, width] of [[false, COLS, ROWS], [true, ROWS, COLS]] as const) {
    const free = (i: number, j: number) => across ? open(j, i) : open(i, j)
    for (let j = 0; j < width; j++) for (const s of [-1, 1]) {
      let start = -1
      for (let i = 0; i <= length; i++) {
        const edge = i < length && free(i, j) && !free(i, j + s)
        if (edge && start < 0) start = i
        if (!edge && start >= 0) {
          const a = start * TILE - h, b = i * TILE - h, k = j * TILE + s * h
          walls.push(across ? bar(k, a, k, b, 0.05) : bar(a, k, b, k, 0.05))
          start = -1
        }
      }
    }
  }
  return walls
}
/** Every solid thing that never moves. */
export const WALLS: Wall[] = [
  ...edges(),
  bar(SAUCER.x, SAUCER.z, SAUCER.x, SAUCER.z, SAUCER.r),
  ...box(TRAILERS[0].x - SHED.width / 2, SHED.back, TRAILERS[3].x + SHED.width / 2, SHED.front),
  ...PARKED.map(({ x, z, yaw, length, r }) => { const k = length / 2 - r, u = Math.sin(yaw) * k, v = Math.cos(yaw) * k; return bar(x - u, z - v, x + u, z + v, r) }),
]
/** Room between a line and the nearest of some walls (m). */
export const room = (a: Point, b: Point, walls: Wall[] = WALLS) => walls.reduce((d, w) => Math.min(d, apart(a.x, a.z, b.x, b.z, w)), Infinity)

/** Room either side of the way from the middle of each tile to the middle of the next, in each direction. Negative if it is shut. */
const gaps = new Map(tiles.map(t => [t[1] * COLS + t[0], DIRS.map(([x, z]) => { const n: Tile = [t[0] + x, t[1] + z]; return open(...n) ? room(centre(t), centre(n)) : -1 })]))
const NARROW = 2.1 // the truck needs this much each side
/** Ways out of a tile for the truck. */
export const exits = (t: Tile) => (gaps.get(t[1] * COLS + t[0]) ?? []).flatMap((g, d) => g > NARROW ? [d] : [])
/** Tiles with room to stop, turn and be found in: where dropped things land. */
export const roomy = tiles.filter(t => room(centre(t), centre(t)) > 3.4 && exits(t).length > 1)

/** Best way from one tile to another without turning round. `dir` is the way the driver is facing. Keeps to the hard ground, and with a trailer in tow to the wide open. `not`: a way it mustn't arrive. */
export function route(from: Tile, to: Tile, dir: number, tow = false, not = -1): [Tile, number][] | undefined {
  interface State { tile: Tile; dir: number; cost: number; last?: State }
  const key = (t: Tile, d: number) => (t[1] * COLS + t[0]) * 4 + d, best = new Map<number, number>([[key(from, dir), 0]]), edge: State[] = [{ tile: from, dir, cost: 0 }]
  while (edge.length) {
    let k = 0
    for (let i = 1; i < edge.length; i++) if (edge[i].cost < edge[k].cost) k = i
    const [s] = edge.splice(k, 1), { tile: t, dir: d } = s
    if (s.cost > best.get(key(t, d))!) continue
    if (t[0] === to[0] && t[1] === to[1] && d !== not) {
      const path: [Tile, number][] = []
      for (let q: State | undefined = s; q; q = q.last) path.unshift([q.tile, q.dir])
      return path
    }
    const gap = gaps.get(t[1] * COLS + t[0])
    for (const n of exits(t)) {
      if (n === (d + 2) % 4) continue
      const next: Tile = [t[0] + DIRS[n][0], t[1] + DIRS[n][1]], g = gap![n]
      const cost = s.cost + (at(...next) === ',' ? tow ? 4 : 2.5 : 1) + (n === d ? 0 : tow ? 1.5 : 0.4) + (tow ? g < 6 ? 12 : 0 : g < 3.6 ? 1.5 : 0)
      if (cost < (best.get(key(next, n)) ?? Infinity)) { best.set(key(next, n), cost); edge.push({ tile: next, dir: n, cost, last: s }) }
    }
  }
}

/** A smooth line through a list of [tile, direction entered], `off` metres left of the middle of the road. */
export function lane(path: [Tile, number][], off: number, loop = false): Point[] {
  const points: Point[] = [], last = path.length - 1
  path.forEach(([tile, into], i) => {
    const out = i < last ? path[i + 1][1] : loop ? path[0][1] : into, c = centre(tile)
    const [ix, iz] = DIRS[into], [ox, oz] = DIRS[out], h = TILE / 2
    // Left of a direction (x, z) is (z, -x).
    const a = { x: c.x - ix * h + iz * off, z: c.z - iz * h - ix * off }, b = { x: c.x + ox * h + oz * off, z: c.z + oz * h - ox * off }
    const m = into === out ? { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } : { x: c.x + (iz + oz) * off, z: c.z - (ix + ox) * off }
    for (let k = 0; k < 6; k++) {
      const t = k / 6, u = 1 - t
      points.push({ x: u * u * a.x + 2 * u * t * m.x + t * t * b.x, z: u * u * a.z + 2 * u * t * m.z + t * t * b.z })
    }
    if (i === last && !loop) points.push(b)
  })
  return points
}

/** True on the flat, false on the pavement beside a service road. */
export function flatAt(x: number, z: number) {
  const [c, r] = tileAt(x, z)
  if (at(c, r) !== '.') return open(c, r)
  const dx = x - c * TILE, dz = z - r * TILE, ex = Math.abs(dx) > KERB ? Math.sign(dx) : 0, ez = Math.abs(dz) > KERB ? Math.sign(dz) : 0
  if (ex && ez) return open(c + ex, r) && open(c, r + ez) && open(c + ex, r + ez)
  return open(c + ex, r + ez)
}

export type Bill = 'light' | 'flat' | 'cone' | 'camera' | 'trailer'
/** Something that gives way when it is hit. `facing`: the way a lamp or a painted flat points. */
export interface Thing extends Post { kind: Exclude<Bill, 'trailer'>; facing: number; text?: string }
const thing = (kind: Thing['kind'], x: number, z: number, facing = 0, text?: string): Thing => ({ kind, x, z, facing, text, r: kind === 'cone' ? 0.3 : kind === 'flat' ? 0.5 : kind === 'camera' ? 0.35 : 0.12, dx: 0, dz: 0, down: false, wobble: 0, soft: kind === 'cone' || kind === 'flat' })
/** Lighting stands: beside every other stretch of road that has a building or the wall along it, half a metre behind the kerb. */
const lamps = () => tiles.filter(([c, r]) => at(c, r) === '.').flatMap(([c, r], i) => {
  const sides = DIRS.map((_, d) => d).filter(d => !open(c + DIRS[d][0], r + DIRS[d][1]))
  if (i % 2 || !sides.length || sides.length > 2 || sides.length === 2 && (sides[0] + sides[1]) % 2) return []
  const d = sides[(i / 2) % sides.length], [x, z] = DIRS[d]
  // Not where a truck has to swing in or out of a bay.
  return BAYS.some(b => Math.hypot(b.x - c * TILE, b.z - r * TILE) < 8) ? [] : [thing('light', c * TILE + x * (KERB + 0.5), r * TILE + z * (KERB + 0.5), Math.atan2(-x, -z))]
})
/** Painted flats: fake walls, leaning on their braces, with the name of the set on them. */
const FLATS: [number, number, string][] = [[24, 36.5, 'SALOON'], [62, 45, 'BANK'], [130, 31, 'MARS'], [165, 35, 'MARS'], [88, 85, 'SKY'], [195, 75, 'SKY'], [75, 94.5, 'CITY'], [195, 95, 'CITY'], [195, 45, 'BOO'], [228, 35, 'BOO']]
const CAMERAS: [number, number][] = [[57.5, 33], [155, 45], [85, 75], [185, 75], [125, 85]]
const CONES: [number, number][] = [
  [35, 35], [45, 35], [132, 46], [145, 45], [205, 45], [216.5, 44.5], // round the sets
  [95, 75], [125, 75.8], [145, 75.8], [165, 84.5], // the red carpets
  [176, 113.5], [188, 113.5], [200, 113.5], // between the trailers
  [72, 85], [72, 87.6],
]

/** The studio lot as the truck feels it. `movers` holds whatever is solid and moves: other vehicles and parked trailers. */
export class Lot implements Ground {
  readonly things: Thing[] = [...lamps(), ...FLATS.map(([x, z, t]) => thing('flat', x, z, 0, t)), ...CAMERAS.map(([x, z]) => thing('camera', x, z, x % 3)), ...CONES.map(([x, z]) => thing('cone', x, z))]
  movers: Wall[] = []
  readonly walls: Wall[] = [...WALLS]
  private hard: Surface
  private grass: Surface
  private dirt: Surface
  constructor(snow = false) {
    const grip = snow ? 0.75 : 1, drag = snow ? 1.15 : 1
    this.hard = { grip, drag }; this.grass = { grip: 0.75 * grip, drag: 9 * drag }; this.dirt = { grip: 0.85 * grip, drag: 2.5 * drag }
  }
  surfaceAt(x: number, z: number) { const c = at(...tileAt(x, z)); return c === ',' ? this.grass : c === 'd' ? this.dirt : this.hard }
  heightAt(x: number, z: number) { return flatAt(x, z) ? 0 : KERB_HEIGHT }
  postsNear(x: number, z: number) { return this.things.filter(p => !p.down && Math.abs(p.x - x) < 7 && Math.abs(p.z - z) < 7) }
  wallsNear(x: number, z: number, reach = 5) {
    const near = (w: Wall) => x > Math.min(w.x0, w.x1) - w.r - reach && x < Math.max(w.x0, w.x1) + w.r + reach && z > Math.min(w.z0, w.z1) - w.r - reach && z < Math.max(w.z0, w.z1) + w.r + reach
    return [...this.walls, ...this.movers].filter(near)
  }
  /** Middle of the closest roomy tile that is at least `min` metres away and passes the test. */
  clearNear(x: number, z: number, min = 0, ok: (p: Point) => boolean = () => true): Point {
    let best: Point = START, distance = Infinity
    for (const t of roomy) {
      const p = centre(t), d = Math.hypot(p.x - x, p.z - z)
      if (d >= min && d < distance && ok(p)) { best = p; distance = d }
    }
    return best
  }
}
