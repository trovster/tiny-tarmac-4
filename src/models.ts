import { Group, Mesh, MeshBasicMaterial } from 'three'
import type { BufferGeometry, Object3D } from 'three'
import type { Item } from './game/Shift'
import { KINDS } from './game/Traffic'
import type { Kind, Mover } from './game/Traffic'
import { clamp, CAPACITY, TUNING } from './game/Vehicle'
import type { Vehicle } from './game/Vehicle'
import { SCENES } from './world/Lot'
import { Batch, flat, shade } from './world/Shapes'

const RED = 0xdf3b30
export const DARK = 0x2a2338, STEEL = 0x8f949c, CREAM = 0xf3ead6, GLASS = 0x2c3f4d
/** How far the bed and cab stand above the chassis (m), and the underside of the bed in the body's own frame. */
const RAISE = 0.4, UNDER = 0.85, WHEEL = 0.52
const paint = flat() // shared by everything that moves
/** Moving things are lifted and warmed at night, so the truck and its boxes still stand out. */
export const vehicleMood = (glow: number) => { paint.color.setRGB(1 + glow * 2.4, 1 + glow * 1.5, 1 + glow * 0.5) }
const lamps = { head: new MeshBasicMaterial({ color: 0xfff2cf }), tail: new MeshBasicMaterial({ color: 0x7a1d1a }) }
export const solid = (b: Batch) => b.mesh(paint)

export function wheel(r: number, w: number, hub: number) {
  const b = new Batch()
  b.cylinder(DARK, r, w, { x: -w / 2, rz: -Math.PI / 2 }, 14).cylinder(hub, r * 0.55, w + 0.05, { x: -w / 2 - 0.025, rz: -Math.PI / 2 }, 8).box(STEEL, w + 0.08, r * 0.9, 0.12, { y: -r * 0.45 })
  return b.geometry()
}
/** Where each box sits on the bed: [x, y, z, size, turn]. Bigger ones at the bottom, so all five show from above. */
const SLOTS: [number, number, number, number, number][] = [
  [0, 1.12, -2.45, 2.15, 0.02], [0, 1.12, -0.15, 2.15, -0.03], [0.08, 2.3, -2.2, 1.72, 0.2], [-0.05, 2.3, -0.3, 1.66, -0.16], [0.02, 3.3, -1.25, 1.36, 0.42],
]
const LAYER = [0, 0, 1, 1, 2]
export const boxSize = (i: number) => SLOTS[clamp(i, 0, CAPACITY - 1)][3]

/** Numbers for the labels, five rows of three. */
const DIGITS = ['010110010010111', '110001010100111', '110001010001110', '101101111001001', '111100110001110']
/** Cowboy, spaceman, ghost, pirate and knight. */
export const COSTUMES = [0xb5793c, 0xd9dee6, 0xf6f4ee, 0xc4342f, 0x7f8fa6]
const items = new Map<string, BufferGeometry>()

/** A costume off the rail: a hanger, the clothes spread flat, and whatever goes on top. */
function costume(b: Batch, look: number, w: number) {
  const c = COSTUMES[look], h = w * 0.22, dark = shade(c, 0.7)
  b.box(c, w * 0.56, h, w * 0.66, { z: w * 0.1 }).taper(c, w * 0.72, h * 0.8, w * 0.3, w * 0.62, w * 0.2, { z: w * 0.34 })
  for (const s of [-1, 1]) b.box(dark, w * 0.2, h * 0.7, w * 0.54, { x: s * w * 0.37, z: -w * 0.02, ry: s * 0.35 })
  b.box(STEEL, w * 0.66, w * 0.05, w * 0.05, { y: h, z: -w * 0.24 }).box(STEEL, w * 0.05, w * 0.05, w * 0.16, { y: h, z: -w * 0.34 }).box(STEEL, w * 0.14, w * 0.05, w * 0.05, { x: w * 0.05, y: h, z: -w * 0.42 })
  const y = h + 0.012, top = { y: h }
  if (look === 0) { // a hat and a kerchief
    b.cylinder(shade(c, 0.62), w * 0.27, w * 0.05, top, 12).cylinder(shade(c, 0.78), w * 0.14, w * 0.2, top, 10).cylinder(DARK, w * 0.145, w * 0.04, { y: h + w * 0.06 }, 10).quad(0xc4342f, w * 0.2, w * 0.16, 0, w * 0.3, y, Math.PI / 4)
  } else if (look === 1) { // a helmet with a gold visor
    b.blob(0xf6f4ee, w * 0.23, { y: h + w * 0.1 }).blob(0xffb52e, w * 0.15, { y: h + w * 0.2, z: w * 0.1 }).box(0xe5772e, w * 0.58, 0.03, w * 0.09, { y, z: w * 0.3 })
  } else if (look === 2) { // a sheet with eye holes
    for (const s of [-1, 1]) b.disc(DARK, w * 0.07, s * w * 0.12, 0, y, 9)
    b.disc(DARK, w * 0.05, 0, w * 0.19, y, 9)
    for (let i = -2; i <= 2; i++) b.cone(c, w * 0.08, w * 0.2, { x: i * w * 0.12, y: h * 0.4, z: w * 0.42, rx: Math.PI / 2 }, 5)
  } else if (look === 3) { // a black hat with a skull, and a striped shirt
    b.box(DARK, w * 0.62, w * 0.12, w * 0.24, { y: h, z: -w * 0.04 }).taper(DARK, w * 0.34, w * 0.12, w * 0.22, w * 0.1, w * 0.1, { y: h + w * 0.1, z: -w * 0.04 }).disc(CREAM, w * 0.055, 0, -w * 0.04, h + w * 0.23)
    for (const z of [0.18, 0.32]) b.box(CREAM, w * 0.56, 0.03, w * 0.06, { y, z: w * z })
  } else { // a plumed helm and a shield
    b.cylinder(shade(c, 1.2), w * 0.17, w * 0.24, { y: h, z: -w * 0.04 }, 10).box(DARK, w * 0.2, 0.03, w * 0.05, { y: h + w * 0.245, z: w * 0.02 }).box(0xc4342f, w * 0.08, w * 0.12, w * 0.3, { y: h + w * 0.24, z: -w * 0.1 }).disc(0xffbe3d, w * 0.15, w * 0.12, w * 0.3, y, 6)
  }
}
/** A packing crate, with the number of its set in the set's colour, and a taste of what is inside. */
function crate(b: Batch, look: number, w: number) {
  const c = SCENES[look].colour, h = w * 0.55, y = h + 0.03, wood = 0xc39a63
  b.box(wood, w, h, w).box(shade(wood, 0.72), w + 0.03, h * 0.16, w + 0.03, { y: h * 0.1 }).box(c, w + 0.04, h * 0.24, w + 0.04, { y: h * 0.4 })
  for (const s of [-1, 1]) for (const v of [-1, 1]) b.box(shade(wood, 0.72), w * 0.11, h + 0.02, w * 0.11, { x: s * w * 0.46, z: v * w * 0.46 })
  for (const i of [-1, 1]) b.box(shade(wood, 0.82), w * 0.02, 0.02, w, { x: i * w * 0.17, y: h })
  const x = -w * 0.14, z = w * 0.14, k = w * 0.085, l = w * 0.6
  b.quad(0xffffff, l, l, x, z, y).quad(c, l * 0.88, l * 0.88, x, z, y + 0.008)
  ;[...DIGITS[look]].forEach((on, i) => { if (+on) b.quad(0xffffff, k * 1.02, k * 1.02, x + (i % 3 - 1) * k, z + (Math.floor(i / 3) - 2) * k, y + 0.016) })
  const p = { x: w * 0.3, z: -w * 0.28 }
  if (look === 0) { b.cylinder(0x4e8a4a, w * 0.07, w * 0.42, { ...p, y: h }, 8); for (const s of [-1, 1]) b.box(0x4e8a4a, w * 0.13, w * 0.07, w * 0.07, { x: p.x + s * w * 0.09, y: h + w * 0.17, z: p.z }).cylinder(0x4e8a4a, w * 0.045, w * 0.16, { x: p.x + s * w * 0.15, y: h + w * 0.17, z: p.z }, 6) } // a cactus
  else if (look === 1) { b.cylinder(0xd9dee6, w * 0.1, w * 0.3, { ...p, y: h }, 10).cone(0xc4342f, w * 0.1, w * 0.18, { ...p, y: h + w * 0.3 }, 10); for (const a of [0, 2.1, 4.2]) b.box(0xc4342f, w * 0.04, w * 0.14, w * 0.14, { x: p.x + Math.sin(a) * w * 0.12, y: h, z: p.z + Math.cos(a) * w * 0.12, ry: a }) } // a rocket
  else if (look === 2) b.blob(0xf07a22, w * 0.17, { ...p, y: h + w * 0.13, sy: 0.8 }).cylinder(0x4e8a4a, w * 0.035, w * 0.09, { ...p, y: h + w * 0.24 }, 6) // a pumpkin
  else if (look === 3) { b.box(DARK, w * 0.4, w * 0.05, w * 0.28, { ...p, y: h }); for (let i = 0; i < 4; i++) b.box(CREAM, w * 0.05, w * 0.06, w * 0.09, { x: p.x - w * 0.15 + i * w * 0.1, y: h, z: p.z - w * 0.09, ry: 0.5 }) } // a clapperboard
  else b.cylinder(0x8b6a3f, w * 0.15, w * 0.3, { ...p, y: h }, 10).cylinder(DARK, w * 0.155, w * 0.04, { ...p, y: h + w * 0.07 }, 10).cylinder(DARK, w * 0.155, w * 0.04, { ...p, y: h + w * 0.2 }, 10) // a barrel
}
function itemGeometry({ kind, look }: Item, size: number) {
  const key = `${kind}${look},${size}`
  let g = items.get(key)
  if (!g) { const b = new Batch(); (kind === 'costume' ? costume : crate)(b, look, size); items.set(key, g = b.geometry()) }
  return g
}
/** A costume or a crate of props, `size` across. */
export function itemMesh(item: Item, size: number) {
  const m = new Mesh(itemGeometry(item, size), paint)
  m.castShadow = m.receiveShadow = true
  return m
}

export class Truck {
  readonly root = new Group()
  private body = new Group()
  private wheels: Object3D[] = []
  private boxes: Mesh[]
  private beacons: Mesh
  private head: Mesh
  private tail: Mesh
  private spin = 0
  /** Extra lean of each layer of boxes (rad) and its speed: each follows the one below. */
  private stack = [0, 0, 0]
  private rate = [0, 0, 0]

  constructor() {
    const base = new Batch(), b = new Batch(), head = new Batch(), tail = new Batch(), lift = -0.92
    // Chassis: stays with the wheels while the body sways above it.
    base.box(DARK, 0.3, 0.16, 0.7, { y: 0.45, z: -3.8 }).box(DARK, 1.5, 0.3, 7, { y: 0.45 }).box(DARK, 2.7, 0.34, 0.3, { y: 0.4, z: 3.55 }).box(STEEL, 0.5, 0.45, 1.2, { x: 1.1, y: 0.35, z: 0.2 }).box(STEEL, 0.5, 0.45, 1.2, { x: -1.1, y: 0.35, z: 0.2 })
    // Bed: planks, side rails and a headboard.
    b.box(0x9b3029, 2.9, 0.22, 5.3, { y: 0.85, z: -1.1 })
    for (let i = 0; i < 9; i++) b.box(shade(0x9a7550, 0.9 + (i % 3) * 0.08), 0.29, 0.06, 5.1, { x: -1.24 + i * 0.31, y: 1.06, z: -1.1 })
    for (const s of [-1, 1]) {
      b.box(RED, 0.12, 0.5, 5.3, { x: s * 1.44, y: 1.05, z: -1.1 }).box(shade(RED, 0.72), 0.16, 0.08, 5.3, { x: s * 1.44, y: 1.55, z: -1.1 })
      for (let i = 0; i < 5; i++) b.box(shade(RED, 0.72), 0.17, 0.5, 0.14, { x: s * 1.45, y: 1.05, z: -3.6 + i * 1.25 })
    }
    b.box(RED, 2.9, 0.5, 0.12, { y: 1.05, z: -3.7 }).box(CREAM, 1.6, 0.26, 0.06, { y: 1.16, z: -3.78 })
    b.box(shade(RED, 0.8), 2.9, 1.5, 0.14, { y: 1.05, z: 1.5 })
    // Cab: a fat, round-shouldered box with a big windscreen.
    b.taper(RED, 2.94, 1.15, 2.1, 2.94, 2.1, { y: 0.7, z: 2.68 }).taper(GLASS, 2.84, 0.78, 2.1, 2.5, 1.0, { y: 1.85, z: 2.58 })
    b.taper(0x7fa3b0, 2.3, 0.64, 2.14, 2.06, 1.16, { y: 1.93, z: 2.62 }) // sky in the windscreen
    b.taper(RED, 2.58, 0.24, 1.24, 2.4, 1.02, { y: 2.6, z: 2.42 }).box(CREAM, 0.5, 0.03, 0.96, { y: 2.83, z: 2.42 }).box(CREAM, 2.96, 0.16, 2.12, { y: 1.5, z: 2.68 })
    for (const s of [-1, 1]) {
      b.box(RED, 0.12, 0.85, 0.12, { x: s * 1.32, y: 1.84, z: 3.52, rx: -0.6 }).box(RED, 0.12, 0.85, 0.12, { x: s * 1.3, y: 1.84, z: 1.75 })
      b.box(DARK, 0.4, 0.07, 0.07, { x: s * 1.62, y: 2.1, z: 3.3 }).box(DARK, 0.1, 0.5, 0.34, { x: s * 1.78, y: 1.8, z: 3.3 })
      head.box(0xffffff, 0.5, 0.3, 0.1, { x: s * 1.02, y: 0.98, z: 3.72 })
      tail.box(0xffffff, 0.42, 0.18, 0.08, { x: s * 1.15, y: 0.88, z: -3.78 })
    }
    b.box(DARK, 1.3, 0.42, 0.08, { y: 0.88, z: 3.73 }).cylinder(STEEL, 0.13, 2.1, { x: -1.22, y: 1.1, z: 1.68 }, 8).cylinder(DARK, 0.16, 0.2, { x: -1.22, y: 3.2, z: 1.68 }, 8)
    b.box(DARK, 1.5, 0.08, 0.34, { y: 2.84, z: 2.08 })
    b.box(DARK, 2, RAISE, 6.6, { y: UNDER - RAISE, z: -0.2 }) // the frame, never taller than the bed's floor
    const lights = new Batch()
    for (const s of [-1, 1]) lights.cylinder(0xff9d2e, 0.17, 0.2, { x: s * 0.55, y: 2.92, z: 2.08 }, 8)
    this.beacons = lights.mesh(new MeshBasicMaterial({ vertexColors: true }), false)
    this.head = head.mesh(lamps.head.clone(), false); this.tail = tail.mesh(lamps.tail.clone(), false)
    this.boxes = SLOTS.map(() => new Mesh(undefined, paint))
    for (const m of this.boxes) m.castShadow = m.receiveShadow = true
    this.body.add(solid(b), this.head, this.tail, this.beacons, ...this.boxes)
    const chassis = solid(base), g = wheel(WHEEL, 0.44, CREAM)
    this.wheels = [[-1, TUNING.rearAxle], [1, TUNING.rearAxle], [-1, TUNING.frontAxle], [1, TUNING.frontAxle]].map(([s, z]) => {
      const pivot = new Group(), m = new Mesh(g, paint)
      m.castShadow = true; pivot.add(m); pivot.position.set(s * TUNING.wheelX, 0, z); return pivot
    })
    chassis.position.y = lift; this.body.position.y = lift + RAISE
    this.root.add(chassis, this.body, ...this.wheels)
  }
  /** World position of a box slot, for boxes hopping on and off. */
  slot(i: number) {
    const [x, y, z] = SLOTS[clamp(i, 0, CAPACITY - 1)]
    this.root.updateMatrixWorld()
    return this.body.localToWorld(this.root.position.clone().set(x, y, z))
  }
  /** Headlamps on or off. */
  lights(on: boolean) { (this.head.material as MeshBasicMaterial).color.set(on ? 0xfff2cf : 0x8f8b80) }
  /**
   * The highest a wheel's middle can be drawn: just under the bed as it leans. A hard sway would carry the wheels up through
   * the planks, so past this they sink into the road instead, which can't be seen from above. See "wheels" in tests/sim.test.mjs.
   */
  private ceiling(x: number) {
    const a = this.body.rotation.z, low = x - Math.sign(a) * 0.25 // the edge of the tyre that the bed comes down on
    return this.body.position.y + UNDER * Math.cos(a) + (low + UNDER * Math.sin(a)) * Math.tan(a) - WHEEL - 0.02
  }
  update(v: Vehicle, alpha: number, dt: number, load: Item[], time: number) {
    const { position, rotation } = v.interpolated(alpha)
    this.root.position.copy(position); this.root.quaternion.copy(rotation)
    this.body.rotation.z = v.roll - v.lean
    this.stack.forEach((_, i) => { // each layer chases the one below: further, and a little later
      const goal = (i ? this.stack[i - 1] : 0) + v.lean * 0.3
      this.rate[i] += ((goal - this.stack[i]) * 90 - this.rate[i] * 7) * dt
      this.stack[i] += this.rate[i] * dt
    })
    this.boxes.forEach((m, i) => {
      const [x, y, z, , turn] = SLOTS[i], tilt = this.stack[LAYER[i]]
      m.visible = i < load.length
      if (m.visible) m.geometry = itemGeometry(load[i], SLOTS[i][3])
      m.position.set(x + Math.sin(tilt) * (0.5 + LAYER[i] * 1.1), y, z)
      m.rotation.set(0, turn, -tilt * 0.8)
    })
    this.spin += v.signedSpeed * dt / WHEEL
    this.wheels.forEach((w, i) => {
      w.position.y = Math.min(v.wheels[i].mount.y - v.wheels[i].length + 0.09, this.ceiling(w.position.x))
      w.rotation.set(0, i > 1 ? -v.steerAngle : 0, 0); w.children[0].rotation.x = this.spin
    })
    ;(this.tail.material as MeshBasicMaterial).color.set(v.reversing ? 0xffffff : v.braking ? 0xff4a3a : 0x7a1d1a)
    ;(this.beacons.material as MeshBasicMaterial).color.setScalar(v.boxes === CAPACITY || v.reversing ? 0.55 + 0.6 * Math.max(0, Math.sin(time * 9)) : 0.6)
  }
}

type Build = (b: Batch, colour: number) => void
const windows = (b: Batch, w: number, l: number, y: number, h: number) => { for (const s of [-1, 1]) for (let z = -l / 2 + 0.6; z < l / 2 - 0.3; z += 1.15) b.box(GLASS, 0.06, h, 0.85, { x: s * w / 2, y, z }) }
const BODIES: Record<Kind, Build> = {
  cart(b, c) { // a golf cart with a striped awning
    b.box(c, 1.9, 0.55, 3, { y: 0.35 }).box(DARK, 1.6, 0.12, 1.2, { y: 0.9, z: 0.1 }).box(CREAM, 1.5, 0.5, 0.25, { y: 0.9, z: -0.55 }).box(shade(c, 0.8), 1.8, 0.35, 0.7, { y: 0.9, z: 1.1 })
    for (const x of [-0.85, 0.85]) for (const z of [-1.1, 0.8]) b.box(STEEL, 0.07, 1.3, 0.07, { x, y: 0.9, z })
    for (let i = 0; i < 6; i++) b.box(i % 2 ? CREAM : c, 0.34, 0.1, 2.3, { x: -0.85 + i * 0.34, y: 2.2, z: -0.15 })
    b.box(0x8b6a3f, 0.8, 0.45, 0.6, { y: 0.9, z: -1.15 })
  },
  van(b, c) { // the crew's, with a light on the roof
    b.box(c, 2.3, 1.5, 4.9, { y: 0.45 }).taper(GLASS, 2.2, 0.62, 1.4, 2, 0.9, { y: 1.95, z: 1.5 }).box(shade(c, 0.92), 2.2, 0.62, 3.1, { y: 1.95, z: -0.85 }).box(c, 2.1, 0.1, 0.9, { y: 2.57, z: 1.3 })
    windows(b, 2.32, 3.4, 2.05, 0.4)
    b.box(0xc4342f, 2.34, 0.22, 4.92, { y: 1.1 }).box(0xff9d2e, 0.5, 0.16, 0.24, { y: 2.67, z: 1.3 })
    for (const z of [-1.9, -1.1, -0.3, 0.5]) b.box(STEEL, 1.7, 0.08, 0.14, { y: 2.57, z })
  },
  catering(b, c) { // the food truck, hatch and all
    b.box(c, 2.4, 1.5, 1.7, { y: 0.5, z: 2.4 }).taper(GLASS, 2.3, 0.7, 1.5, 2, 1.1, { y: 2, z: 2.4 }).box(shade(c, 1.15), 2.1, 0.14, 1.1, { y: 2.7, z: 2.4 })
    b.box(DARK, 2.2, 0.35, 6.4, { y: 0.55 }).box(CREAM, 2.5, 2.3, 4.5, { y: 1, z: -0.95 }).box(c, 2.52, 0.5, 4.52, { y: 1.5, z: -0.95 }).box(shade(CREAM, 0.85), 2.2, 0.05, 4.2, { y: 3.3, z: -0.95 })
    for (let i = 0; i < 6; i++) b.box(i % 2 ? CREAM : 0xc4342f, 0.7, 0.08, 0.55, { x: -1.55, y: 2.55, z: -2.3 + i * 0.55, rz: 0.3 })
    b.cylinder(c, 0.8, 0.05, { y: 3.35, z: -0.95 }, 14).cylinder(CREAM, 0.6, 0.06, { y: 3.36, z: -0.95 }, 14)
    for (const x of [-0.16, 0, 0.16]) b.box(c, 0.05, 0.03, 0.34, { x, y: 3.42, z: -1.15 }) // a fork
    b.box(c, 0.1, 0.03, 0.6, { y: 3.42, z: -0.75 }).box(c, 0.42, 0.03, 0.1, { y: 3.42, z: -0.98 })
  },
  dolly(b, c) { // a camera car: a flat bed, a crane arm and the camera on its end
    b.box(c, 2.3, 0.6, 5.4, { y: 0.45 }).box(shade(c, 0.8), 2.2, 1, 1.4, { y: 1.05, z: 1.9 }).taper(GLASS, 2.1, 0.5, 1.3, 1.9, 0.9, { y: 2.05, z: 1.9 })
    b.cylinder(DARK, 0.6, 0.6, { y: 1.05, z: -1.2 }, 10).box(0xffbe3d, 0.3, 0.24, 3.8, { y: 2.1, z: -0.3, rx: -0.12 }).box(DARK, 0.9, 0.5, 0.5, { y: 1.5, z: -2.3 })
    b.box(DARK, 0.6, 0.55, 0.85, { y: 2.3, z: 1.5 }).cylinder(STEEL, 0.2, 0.4, { y: 2.55, z: 1.9, rx: Math.PI / 2 }, 10)
    for (const s of [-1, 1]) b.cylinder(DARK, 0.3, 0.22, { x: -0.11, y: 3.1, z: 1.5 + s * 0.3, rz: -Math.PI / 2 }, 10)
  },
}
/** The other vehicles: oversized, and they sway too. */
export class TrafficModel {
  readonly root = new Group()
  private body = new Group()
  private wheels: Mesh[] = []
  private brakes: Mesh
  private spin = 0
  constructor(m: Mover) {
    const { length, width, axle } = KINDS[m.kind], head = new Batch(), tail = new Batch(), r = m.kind === 'cart' ? 0.38 : 0.48, g = wheel(r, 0.34, STEEL)
    for (const s of [-1, 1]) { head.box(0xffffff, 0.42, 0.24, 0.08, { x: s * (width / 2 - 0.36), y: 0.72, z: length / 2 + 0.02 }); tail.box(0xffffff, 0.34, 0.2, 0.08, { x: s * (width / 2 - 0.3), y: 0.75, z: -length / 2 - 0.02 }) }
    const b = new Batch()
    BODIES[m.kind](b, m.colour)
    this.brakes = tail.mesh(lamps.tail.clone(), false)
    this.body.add(solid(b), head.mesh(lamps.head, false), this.brakes)
    for (const s of [-1, 1]) for (const z of [-axle, axle]) { const w = new Mesh(g, paint); w.position.set(s * (width / 2 - 0.2), r, z); w.castShadow = true; this.wheels.push(w); this.root.add(w) }
    this.root.add(this.body)
  }
  update(m: Mover, dt: number) {
    this.root.position.set(m.x, 0, m.z); this.root.rotation.y = m.yaw; this.body.rotation.z = -m.lean
    this.spin += m.v * dt / 0.48
    for (const w of this.wheels) w.rotation.x = this.spin
    ;(this.brakes.material as MeshBasicMaterial).color.set(m.v < 0.3 ? 0xff4a3a : 0x7a1d1a)
  }
}
