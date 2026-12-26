import { Group, Mesh, MeshLambertMaterial } from 'three'
import type { Trailer } from '../game/Tow'
import { CREAM, DARK, GLASS, solid, STEEL, wheel } from '../models'
import { Batch, shade } from './Shapes'

/** Each star's colour. */
export const STARS = [0xe667a3, 0x3b86d8, 0xffbe3d, 0x8a56b8]
const hubs = new MeshLambertMaterial({ vertexColors: true })

/** A star's trailer, nose along +z: rounded ends, a stripe in their colour and a big gold star on the roof. */
export class TrailerModel {
  readonly root = new Group()
  private body = new Group()
  constructor(index: number) {
    const b = new Batch(), c = STARS[index]
    b.box(DARK, 2.3, 0.2, 5, { y: 0.55 }).box(CREAM, 2.6, 1.7, 4.4, { y: 0.75 }).taper(CREAM, 2.6, 1.7, 0.7, 2.2, 0.3, { y: 0.75, z: 2.3 }).taper(CREAM, 2.6, 1.7, 0.7, 2.2, 0.3, { y: 0.75, z: -2.3 })
    b.box(c, 2.62, 0.45, 4.6, { y: 1.15 }).taper(shade(CREAM, 0.94), 2.6, 0.3, 4.8, 2, 4.2, { y: 2.45 }).box(c, 1.9, 0.04, 3.9, { y: 2.75 })
    for (const s of [-1, 1]) for (const z of [-1.4, 0.4]) b.box(GLASS, 0.06, 0.55, 1, { x: s * 1.31, y: 1.75, z })
    b.box(0x8b6a3f, 0.08, 1.5, 0.75, { x: -1.32, y: 0.75, z: 1.55 })
    const star = Array.from({ length: 10 }, (_, i): [number, number] => { const a = i / 10 * Math.PI * 2 + Math.PI, r = i % 2 ? 0.42 : 1; return [Math.sin(a) * r, Math.cos(a) * r] })
    b.poly(0xffd23f, star.reverse(), { y: 2.81 })
    b.box(DARK, 0.14, 0.14, 0.9, { y: 0.55, z: 3 }).cylinder(STEEL, 0.1, 0.3, { y: 0.55, z: 3.3 }, 6)
    this.body.add(solid(b))
    const g = wheel(0.45, 0.34, CREAM)
    for (const s of [-1, 1]) { const w = new Mesh(g, hubs); w.position.set(s * 1.2, 0.45, -0.3); w.castShadow = true; this.root.add(w) }
    this.root.add(this.body)
  }
  update(t: Trailer) { this.root.position.set(t.x, 0, t.z); this.root.rotation.y = t.yaw; this.body.rotation.z = -t.roll }
}
