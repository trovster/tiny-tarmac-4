import { centre, room, roomy, SHED, WALLS } from '../world/Lot'
import type { Lot, Point, Pose, Thing } from '../world/Lot'
import { clamp, closestOnSegments } from './Vehicle'
import type { Vehicle, Wall } from './Vehicle'

/** The hitch is this far behind the middle of the truck, and the trailer's wheels this far behind the hitch (m). */
export const HITCH = 4.1, BAR = 5
const FOLD = 1.48 // the furthest the trailer can fold round towards the side of the truck (rad)
const NOSE = 2.6, TAIL = 3, THICK = 1.3 // half sizes of a trailer (m), from its wheels
const OUT = SHED.front + 5.2 // z where a trailer is clear of its shed
export const RING = 3.4 // radius of the ring to stop in (m)
export const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const ahead = (p: Pose, d: number): Point => ({ x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d })

/** A trailer's body, as a wall. */
export function shape(p: Pose): Wall[] {
  const f = ahead(p, NOSE - THICK), b = ahead(p, THICK - TAIL)
  return [{ x0: b.x, z0: b.z, x1: f.x, z1: f.z, r: THICK }]
}
/** parked: waiting to be hitched up. adrift: rolling to a stop after breaking loose. parking: rolling on to the red carpet, where it is then home. */
export type TrailerState = 'parked' | 'towed' | 'adrift' | 'parking' | 'home'

/** A star's trailer: in its shed, behind the truck, or delivered. No forces, only geometry. */
export class Trailer implements Pose {
  x: number
  z: number
  /** Roll (rad), positive to its left: it rocks a little on its wheels. */
  roll = 0
  yaw = 0
  state: TrailerState = 'parked'
  readonly index: number
  /** Still coming out of the shed, which it can't touch. */
  private inside = true
  private bar = BAR
  private age = 0
  /** Where it is rolling from, and to. */
  private drift: [from: Pose, to: Pose] = [{ x: 0, z: 0, yaw: 0 }, { x: 0, z: 0, yaw: 0 }]
  constructor(index: number, home: Point) { this.index = index; this.x = home.x; this.z = home.z }

  get walls() { return shape(this) }
  get solid() { return this.state === 'parked' }
  /** Where to stop the truck to hitch up. */
  get ring(): Point { return ahead(this, 9.8) }
  /** True if the back of the truck is towards the trailer, or at least its side. */
  faces(v: Vehicle) {
    const dx = v.position.x - this.x, dz = v.position.z - this.z, d = Math.hypot(dx, dz) || 1, f = v.forward
    return (f.x * dx + f.z * dz) / d > -0.65
  }
  hitch(v: Vehicle) {
    const h = hitchOf(v)
    this.state = 'towed'; this.bar = Math.max(1, Math.hypot(h.x - this.x, h.z - this.z)); this.follow(v, 0)
  }
  private follow(v: Vehicle, dt: number) {
    const h = hitchOf(v), old = this.yaw
    this.bar += clamp(BAR - this.bar, -4.5 * dt, 4.5 * dt)
    if (this.inside) { // straight out of the shed, turning its nose to the truck as it comes
      const dx = h.x - this.x, reach = Math.sqrt(Math.max(0, this.bar ** 2 - dx * dx))
      this.z = Math.max(this.z, h.z - reach)
      const want = Math.atan2(dx, Math.max(0.5, h.z - this.z))
      this.yaw += angle(want - this.yaw) * Math.min(1, dt * 6)
      if (this.z > OUT || Math.abs(dx) > this.bar) this.inside = false
      return
    }
    // A trailer: the wheels keep their distance from the hitch and never slip sideways.
    let yaw = Math.atan2(h.x - this.x, h.z - this.z)
    const fold = angle(yaw - v.yaw)
    if (Math.abs(fold) > FOLD) yaw = v.yaw + Math.sign(fold) * FOLD
    this.yaw = yaw; this.x = h.x - Math.sin(yaw) * this.bar; this.z = h.z - Math.cos(yaw) * this.bar
    if (dt) this.roll += (clamp(angle(yaw - old) / dt * v.speed * -0.02, -0.12, 0.12) - this.roll) * Math.min(1, dt * 5)
  }
  /**
   * One step behind the truck. Returns how hard the trailer hit something solid (m/s), after moving the truck back out of it,
   * and anything it knocked over.
   */
  tow(v: Vehicle, dt: number, lot: Lot): { hit: number; felled: Thing[] } {
    const before = { x: this.x, z: this.z, yaw: this.yaw }
    this.follow(v, dt)
    if (this.inside) return { hit: 0, felled: [] }
    let hit = 0
    const felled: Thing[] = [], walls = lot.wallsNear(this.x, this.z, 6)
    for (let pass = 0; pass < 3; pass++) {
      let clear = true
      for (const w of walls) for (const part of shape(this)) {
        const [a, b] = closestOnSegments(part.x0, part.z0, part.x1, part.z1, w.x0, w.z0, w.x1, w.z1)
        let nx = a[0] - b[0], nz = a[1] - b[1]
        const d = Math.hypot(nx, nz), depth = part.r + w.r - d
        if (depth <= 0) continue
        clear = false
        if (d > 1e-4) { nx /= d; nz /= d } else { const l = Math.hypot(this.x - b[0], this.z - b[1]) || 1; nx = (this.x - b[0]) / l; nz = (this.z - b[1]) / l }
        // How fast the part that touched was moving: with the trailer, and round its wheels.
        const spin = angle(this.yaw - before.yaw) / dt, rx = a[0] - this.x, rz = a[1] - this.z
        hit = Math.max(hit, -(((this.x - before.x) / dt + spin * rz) * nx + ((this.z - before.z) / dt - spin * rx) * nz))
        // Swing the trailer clear if the bar allows it; the truck gives way for the rest.
        this.x += nx * depth; this.z += nz * depth
        const h = hitchOf(v), l = Math.hypot(h.x - this.x, h.z - this.z) || 1, give = l - this.bar
        v.position.x -= (h.x - this.x) / l * give; v.position.z -= (h.z - this.z) / l * give
        this.yaw = Math.atan2(h.x - this.x, h.z - this.z)
        const into = v.velocity.x * nx + v.velocity.z * nz
        if (into < 0) { v.velocity.x -= nx * into; v.velocity.z -= nz * into; v.velocity.x *= 0.985; v.velocity.z *= 0.985 }
      }
      if (clear) break
    }
    for (const p of lot.things) {
      if (p.down || Math.abs(p.x - this.x) > 6 || Math.abs(p.z - this.z) > 6) continue
      if (!shape(this).some(w => { const [a, b] = closestOnSegments(p.x, p.z, p.x, p.z, w.x0, w.z0, w.x1, w.z1); return Math.hypot(a[0] - b[0], a[1] - b[1]) < w.r + p.r })) continue
      const s = v.speed || 1
      p.down = true; p.dx = v.velocity.x / s; p.dz = v.velocity.z / s; felled.push(p)
      if (!p.soft) { v.velocity.x *= 0.6; v.velocity.z *= 0.6 }
    }
    return { hit, felled }
  }
  /** The bar breaks: it rolls to a clear spot near by. */
  breakLoose(v: Vehicle, lot: Lot) { this.glide(resting(this, v, lot), 'adrift') }
  /** Lets go by the red carpet: it rolls on to it. */
  park(to: Pose) { this.glide(to, 'parking') }
  private glide(to: Pose, state: TrailerState) {
    this.drift = [{ x: this.x, z: this.z, yaw: this.yaw }, to]
    this.state = state; this.age = 0; this.inside = false
  }
  /** Puts it straight behind the truck, after the truck has been moved. */
  line(v: Vehicle) { const h = hitchOf(v); this.inside = false; this.bar = BAR; this.yaw = v.yaw; this.x = h.x - Math.sin(v.yaw) * BAR; this.z = h.z - Math.cos(v.yaw) * BAR }

  step(dt: number) {
    if (this.state !== 'adrift' && this.state !== 'parking') return
    this.age += dt
    const t = Math.min(1, this.age / (this.state === 'adrift' ? 1.1 : 1.8)), k = t * (2 - t), [a, b] = this.drift
    this.x = a.x + (b.x - a.x) * k; this.z = a.z + (b.z - a.z) * k; this.yaw = a.yaw + angle(b.yaw - a.yaw) * k; this.roll = Math.sin(t * 14) * 0.09 * (1 - t)
    if (t === 1) { this.state = this.state === 'adrift' ? 'parked' : 'home'; this.roll = 0 }
  }
}
export function hitchOf(v: Vehicle): Point { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); return { x: v.position.x - s * HITCH, z: v.position.z - c * HITCH } }

/** Can a trailer stand here, with room for the truck to get to its nose? */
export const fits = (p: Pose, walls: Wall[] = WALLS) => {
  const ring = ahead(p, 9.8)
  return shape(p).every(w => room({ x: w.x0, z: w.z0 }, { x: w.x1, z: w.z1 }, walls) > w.r + 0.6) && room({ x: ring.x - 4, z: ring.z }, { x: ring.x + 4, z: ring.z }, walls) > 1.8 && room({ x: ring.x, z: ring.z - 4 }, { x: ring.x, z: ring.z + 4 }, walls) > 1.8
}
/** The nearest place for a trailer to stand, clear of the truck, turned as little as possible. */
function resting(p: Pose, v: Vehicle, lot: Lot): Pose {
  const { x, z } = v.position, off = (q: Point) => Math.hypot(q.x - p.x, q.z - p.z)
  for (const q of roomy.map(centre).sort((a, b) => off(a) - off(b))) for (const yaw of [0, 1, 2, 3].map(k => k * Math.PI / 2).sort((a, b) => Math.abs(angle(a - p.yaw)) - Math.abs(angle(b - p.yaw)))) {
    const pose = { ...q, yaw }
    if (fits(pose, lot.walls) && shape(pose).every(w => room({ x, z }, { x, z }, [w]) > 5)) return pose
  }
  return { x: p.x, z: p.z, yaw: p.yaw }
}
