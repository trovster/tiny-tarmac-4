import { CREAM, DARK, GLASS, STEEL } from '../models'
import { KERB_HEIGHT, PARKED, SAUCER, SCENES, SPOTS, STORE, TRAILERS, WARDROBE } from './Lot'
import { Batch, shade } from './Shapes'
import type { Colour, Grid } from './Shapes'

type Pick = <T>(list: readonly T[]) => T
/** clean: like solid, but no snow settles on it and it is lit up at night. onair: the red lamps, lit while the cameras roll. */
export interface Kit { ground: Grid; solid: Grid; clean: Grid; leaves: Grid; glass: Grid; onair: Grid; rand: () => number; pick: Pick }
/** Lettering for Scenery.ts to paint: text, colour, width (m), x, z, turn and height. */
export type Label = [text: string, colour: string, width: number, x: number, z: number, ry: number, y: number]

const WINDOW = 0x5f8494, TIMBER = 0x9a6b43
const Y = KERB_HEIGHT
export const hex = (c: number) => '#' + c.toString(16).padStart(6, '0')

/** Fans, vents and skylights, scattered over a flat roof. */
function clutter(b: Batch, g: Batch, { rand }: Kit, x: number, z: number, w: number, d: number, y: number, felt: Colour) {
  for (let i = 0; i < w * d / 14; i++) { const pw = 1 + rand() * 4, pd = 0.8 + rand() * 2.4; b.box(shade(felt, 0.88 + rand() * 0.22), pw, 0.02, pd, { x: x + (rand() - 0.5) * (w - pw), y: y + i * 0.003, z: z + (rand() - 0.5) * (d - pd) }) }
  for (let u = -w / 2 + 2.6; u <= w / 2 - 2; u += 4.6) for (let v = -d / 2 + 2; v <= d / 2 - 1.6; v += 4.2) {
    const what = rand(), p = { x: x + u + rand() - 0.5, z: z + v + rand() - 0.5 }
    if (what < 0.32) { b.box(0xc3c6c8, 1.9, 0.9, 1.7, { ...p, y }).cylinder(0x4a4d55, 0.65, 0.06, { ...p, y: y + 0.9 }, 12); for (const a of [0.4, 1.97]) b.box(0x8d9196, 1.15, 0.03, 0.16, { ...p, y: y + 0.97, ry: a }) }
    else if (what < 0.58) { b.box(0xd9d4c8, 2.6, 0.3, 1.6, { ...p, y }); g.box(0x6b97a6, 2.3, 0.1, 1.3, { ...p, y: y + 0.28 }) }
    else if (what < 0.74) b.box(0x9ea3a8, 3, 0.45, 0.5, { ...p, y, ry: Math.floor(rand() * 2) * Math.PI / 2 }).cylinder(0x8d9196, 0.3, 0.7, { x: p.x + 1.1, y, z: p.z }, 8)
    else if (what < 0.84) b.cylinder(0x8d9196, 0.26, 0.9, { ...p, y }, 8).cylinder(0x6b6e75, 0.38, 0.12, { ...p, y: y + 0.9 }, 8)
  }
}
/** Tall windows between white columns, along a wall that faces north or south. */
function windows(b: Batch, g: Batch, x: number, z: number, w: number, y: number, h: number) {
  g.box(WINDOW, w, h, 0.12, { x, y, z })
  const n = Math.round(w / 1.9)
  for (let i = 0; i <= n; i++) b.box(CREAM, 0.16, h, 0.24, { x: x - w / 2 + i * w / n, y, z })
}

/** A red lamp on a short post: it lights up while the cameras are rolling. */
function beacon({ solid, onair }: Kit, x: number, z: number, y: number) {
  solid.at(x, z).cylinder(DARK, 0.45, 0.25, { y }, 10)
  onair.at(x, z).cylinder(0xffffff, 0.34, 0.5, { y: y + 0.25 }, 10, 0.2)
}
/** The door on to a set, facing south: its colour, its name, and ON AIR lamps either side. */
function door(kit: Kit, labels: Label[], colour: number, name: string, x: number, z: number) {
  const c = kit.clean.put({ x, z }, 0, Y), b = kit.solid.put({ x, z }, 0, Y)
  c.box(colour, 6, 3.4, 0.4, { z: -0.25 }).box(colour, 6.8, 0.24, 1.3, { y: 3.2, z: 0.2 })
  b.box(DARK, 4.4, 2.7, 0.2, { z: -0.1 }).box(STEEL, 0.1, 2.7, 0.24, { z: -0.1 }).box(shade(colour, 0.85), 5, 0.04, 1.6, { z: 0.8 })
  for (const s of [-1, 1]) beacon(kit, x + s * 3.9, z - 0.1, Y + 2.9)
  labels.push([name, '#ffffff', Math.min(6.4, name.length * 0.6), x, z + 0.25, 0, Y + 3.48])
}
/** Its number, on a plate that can be read from above. */
function plate(kit: Kit, labels: Label[], i: number, x: number, z: number, y: number) {
  const { colour } = SCENES[i]
  kit.clean.put({ x, z }, 0, Y).cylinder(shade(colour, 0.7), 4.05, y, {}, 24).cylinder(0xffffff, 3.9, 0.12, { y }, 24).cylinder(colour, 3.5, 0.18, { y }, 24)
  labels.push([String(i + 1), '#ffffff', 4.6, x, z + 0.1, 0, Y + y + 0.26])
}
/** A soundstage: a great windowless box with a barrel roof, its number on top and its door to the south. */
function stage(kit: Kit, labels: Label[], x0: number, x1: number, z0: number, z1: number, colour: number, number?: number) {
  const w = x1 - x0 - 1.6, d = z1 - z0 - 2.6, x = (x0 + x1) / 2, z = (z0 + z1) / 2 - 0.3, H = 5, b = kit.solid.put({ x, z }, 0, Y), wall = 0xd9c9a8
  b.box(wall, w, H, d).box(shade(wall, 0.8), w + 0.4, 0.4, d + 0.4, { y: H - 0.2 }).box(colour, w + 0.5, 0.3, d + 0.5, { y: H })
  const roof = 0x97a2ac, n = Math.round(w / 9), a = w / n
  for (let j = 0; j < n; j++) {
    const u = -w / 2 + a * (j + 0.5)
    b.cylinder(shade(roof, j % 2 ? 1 : 0.93), a / 2, d - 0.2, { x: u, y: H + 0.2, z: -d / 2 + 0.1, rx: Math.PI / 2, sz: 0.4 }, 16)
    for (let v = -d / 2 + 1.4; v < d / 2; v += 2.6) b.cylinder(shade(roof, 0.8), a / 2 + 0.03, 0.12, { x: u, y: H + 0.2, z: v, rx: Math.PI / 2, sz: 0.405 }, 16)
  }
  for (let u = -w / 2 + 2; u < w / 2 - 1; u += 4) b.box(shade(wall, 0.85), 0.5, H, 0.2, { x: u, z: d / 2 + 0.05 })
  if (number !== undefined) plate(kit, labels, number, x, z, H + a * 0.2 + 1)
}
/** A street of false fronts: tall painted boards with little sheds behind. */
function western(kit: Kit, labels: Label[], x0: number, x1: number, z: number, names: string[]) {
  const { solid, rand, pick } = kit, a = (x1 - x0 - 1) / names.length
  names.forEach((name, i) => {
    const x = x0 + 0.5 + a * (i + 0.5), b = solid.put({ x, z }, 0, Y), c = pick([0xb5563c, 0x6d8a5a, 0xc9a25c, 0x7f8fa6, TIMBER]), h = 3.2 + rand()
    b.box(c, a - 0.5, h, 6, { z: -1 }).gable(shade(TIMBER, 0.75), shade(c, 0.85), a - 0.2, 1.4, 6.4, { y: h, z: -1 })
    b.box(shade(c, 1.12), a - 0.3, h + 2.2, 0.35, { z: 2.2 }).box(CREAM, a - 0.1, 0.2, 0.55, { y: h + 2.2, z: 2.2 }).box(shade(TIMBER, 0.9), a - 0.3, 0.2, 1.4, { y: 2.3, z: 3 }).box(DARK, 1.2, 2, 0.1, { z: 2.42 })
    for (const s of [-1, 1]) b.box(TIMBER, 0.14, 2.3, 0.14, { x: s * (a / 2 - 0.4), z: 3.6 })
    labels.push([name, '#fff6e4', Math.min(a - 1, name.length * 0.9), x, z + 2.6, 0, Y + h + 2.45])
  })
}
/** A crooked house with steep roofs, a turret and pumpkins on the step. */
function haunted(kit: Kit, labels: Label[]) {
  const x = 215, z = 25, b = kit.solid.put({ x, z }, 0, Y), g = kit.glass.put({ x, z }, 0, Y), wall = 0x6b6480, roof = 0x3d3550
  b.box(wall, 17, 5, 14, { z: -1 }).gable(roof, shade(wall, 0.8), 17.8, 4.4, 14.8, { y: 5, z: -1 })
  b.box(shade(wall, 1.1), 5, 8, 5, { x: -5, z: 4 }).cone(roof, 4, 5, { x: -5, y: 8, z: 4, ry: Math.PI / 4 }, 4)
  b.box(shade(wall, 0.9), 1.4, 3, 1.4, { x: 4, y: 7, z: -3, rz: 0.12 })
  for (const u of [-6, -1, 3, 6.5]) g.box(0xffc14a, 1.3, 1.6, 0.1, { x: u, y: 1.7, z: 6.05 })
  for (const u of [-3.6, 2.4, 5]) b.blob(0xf07a22, 0.5, { x: u, y: 0.45, z: 7.4, sy: 0.8 })
  plate(kit, labels, 2, x + 1.5, z - 1, 11)
}
/** The saucer that has landed on the space set, with craters and a rocket. */
function spaceSet(kit: Kit, labels: Label[]) {
  const { x, z, r } = SAUCER, b = kit.solid.put({ x, z }, 0, Y), c = kit.clean.put({ x, z }, 0, Y), n = 24, silver = 0xc3ccd6
  b.cylinder(shade(silver, 0.7), r * 0.55, 1.2, {}, n).cylinder(silver, r * 0.6, 1.1, { y: 1.2 }, n, r).cylinder(shade(silver, 0.9), r, 1.4, { y: 2.3 }, n, r * 0.45)
  c.blob(0x74d6c8, r * 0.42, { y: 3.6, sy: 0.7 })
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.blob([0xffd27a, 0x7fd4ff, 0xff9ec0][i % 3], 0.34, { x: Math.sin(a) * r * 0.86, y: 2.75, z: Math.cos(a) * r * 0.86 }) }
  const k = kit.solid.put({ x: 126, z: 22 }, 0, Y) // a rocket, waiting its turn
  k.cylinder(0xe9ecf0, 1.3, 6, { y: 1 }, 12).cone(0xc4342f, 1.3, 2.4, { y: 7 }, 12)
  for (const a of [0, 2.1, 4.2]) k.box(0xc4342f, 0.25, 2.4, 1.8, { x: Math.sin(a) * 1.5, z: Math.cos(a) * 1.5, ry: a })
  const g = kit.ground.put({ x, z })
  for (const [u, v, s] of [[-13, 12, 2.2], [11, 14, 1.4], [16, -6, 2.6], [-17, -4, 1.6], [8, 20, 1]]) g.disc(0x6f7786, s, u, v, 0.03).disc(0x9aa3b2, s * 0.65, u + s * 0.15, v, 0.035)
  beacon(kit, x - 5.4, z + 7.6, Y + 0.4); beacon(kit, x + 5.4, z + 7.6, Y + 0.4)
  plate(kit, labels, 1, x, z - 0.5, 5.2)
  const d = SCENES[1].door
  door(kit, labels, SCENES[1].colour, SCENES[1].name.toUpperCase(), d.x, d.z + 0.4)
}
/** Flat-roofed: the prop store, wardrobe and the offices. */
function block(kit: Kit, labels: Label[], x0: number, x1: number, z0: number, z1: number, colour: number, name?: string) {
  const w = x1 - x0 - 1.6, d = z1 - z0 - 3, x = (x0 + x1) / 2, z = (z0 + z1) / 2 - 0.7, H = 4.2, b = kit.solid.put({ x, z }, 0, Y), g = kit.glass.put({ x, z }, 0, Y), felt = 0x8b8378
  b.box(colour, w, H, d).box(shade(colour, 0.75), w + 0.4, 0.4, d + 0.4, { y: H - 0.1 }).box(felt, w - 0.4, 0.1, d - 0.4, { y: H + 0.3 })
  windows(b, g, 0, -d / 2, w - 1.4, 1, 2.2); windows(b, g, 0, d / 2, w - 1.4, 1, 2.2)
  clutter(b, g, kit, 0, 0, w - 1, d - 1, H + 0.36, felt)
  if (name) { kit.clean.put({ x, z }, 0, Y).box(shade(colour, 0.6), Math.min(w - 0.6, name.length * 1.5), 0.3, 3.4, { y: H + 0.5 }); labels.push([name, '#fff6e4', Math.min(w - 1.2, name.length * 1.35), x, z, 0, Y + H + 0.84]) }
}
/** A red carpet, rope posts and a director's chair, where each star's trailer ends up. */
function carpets(kit: Kit, labels: Label[]) {
  for (const s of SPOTS) {
    const { x, z } = s.park, b = kit.solid.put({ x, z }, 0, Y), g = kit.ground.put({ x, z })
    g.quad(0x4a4550, 19.4, 9.4, 0, 0, 0.12).quad(0xb33544, 17, 5.4, 0, 0.2, 0.13).quad(0xb33544, 3.4, 10, s.x - x, 6, 0.14)
    for (const u of [-9, -4.5, 4.5, 9]) b.cylinder(0xd9b14a, 0.16, 1.1, { x: u, z: 4.2 }, 8).blob(0xffd23f, 0.22, { x: u, y: 1.25, z: 4.2 })
    for (const u of [-8, 8]) b.box(DARK, 1, 0.08, 0.8, { x: u, y: 0.9, z: -2.6 }).box(0x3b86d8, 1, 0.6, 0.08, { x: u, y: 1.2, z: -3 }).box(TIMBER, 0.1, 0.9, 0.7, { x: u - 0.45, z: -2.6 }).box(TIMBER, 0.1, 0.9, 0.7, { x: u + 0.45, z: -2.6 })
    labels.push(['STAR', '#ffd23f', 4, x, z - 3.6, 0, Y + 0.2])
  }
}
/** Bays for the trailers, divided by hedges, each with a number. */
function trailerPark({ solid, ground, leaves }: Kit, labels: Label[]) {
  TRAILERS.forEach(({ x }, i) => {
    ground.at(x, 109).quad(0x6d6a72, 11.6, 7, 0, 0, 0.02)
    solid.at(x, 105.6).box(0x8b8378, 11.6, 1.8, 0.4)
    for (const s of [-1, 1]) leaves.at(x, 108).box(0xc7d6b0, 0.6, 1.1, 5, { x: s * 5.8 })
    labels.push(['ABCD'[i], '#fff6e4', 2, x + 3.8, 109, 0, 0.12])
  })
}

const PAINTS = [0x5b86c4, 0xe7e2d8, 0x5f8f6a, 0x8f949c, 0xc98a3c, 0x6d5f96, 0x3f8f86, 0xd9cdb4]
function car({ solid, glass }: Kit, x: number, z: number, ry: number, y: number, i: number) {
  const b = solid.put({ x, z }, ry, y), c = PAINTS[i % PAINTS.length]
  b.taper(c, 1.8, 0.7, 3.7, 1.7, 3.5, { y: 0.3 }).taper(c, 1.35, 0.12, 1.4, 1.2, 1.1, { y: 1.5, z: -0.2 }); glass.put({ x, z }, ry, y).taper(GLASS, 1.6, 0.52, 2.2, 1.3, 1.4, { y: 1, z: -0.2 })
  for (const s of [-1, 1]) for (const v of [-1.2, 1.2]) b.box(DARK, 0.3, 0.6, 0.6, { x: s * 0.8, z: v })
}
export function tree({ solid, leaves, rand }: Kit, x: number, z: number, r = 1.6 + rand() * 0.9) {
  solid.at(x, z).cylinder(0x6b5140, 0.18, r * 1.3, {}, 6)
  const b = leaves.at(x, z), light = 0.74 + rand() * 0.16
  b.blob(shade(0xffffff, light * 0.66), r, { y: r * 1.5, sy: 0.75, ry: rand() * 6 })
  for (let i = 0, a = rand() * 6; i < 5; i++, a += 1.26 + rand() * 0.3) { // clumps round the crown, lighter towards the top
    const q = r * (0.42 + rand() * 0.16), high = rand()
    b.blob(shade(0xffffff, light * (0.8 + high * 0.24)), q, { x: Math.cos(a) * r * 0.62, y: r * (1.75 + high * 0.35), z: Math.sin(a) * r * 0.62, sy: 0.85, ry: rand() * 6, rx: rand() })
  }
  b.blob(shade(0xffffff, light * 1.12), r * 0.5, { x: -r * 0.1, y: r * 2.2, z: -r * 0.1, sy: 0.8, ry: rand() * 6 })
}


/** Odds and ends left about the lot, each pointing along its own +z. */
function parked(kit: Kit) {
  const { solid, rand, pick } = kit
  for (const p of PARKED) {
    const b = solid.put(p, p.yaw)
    if (p.kind === 'catering') {
      b.box(0xf2f0ea, 2.5, 2.4, 6.6, { y: 0.6 }).box(0xc4342f, 2.52, 0.4, 6.62, { y: 1.2 })
      for (let i = 0; i < 8; i++) b.box(i % 2 ? CREAM : 0xc4342f, 1.2, 0.1, 0.6, { x: 1.7, y: 2.5, z: -2.1 + i * 0.6, rz: -0.25 })
      for (const s of [-1, 1]) for (const v of [-2.2, 2.2]) b.cylinder(DARK, 0.55, 0.4, { x: s * 1.2 - 0.2, y: 0.55, z: v, rz: -Math.PI / 2 }, 10)
    } else if (p.kind === 'cars') car(kit, p.x, p.z, p.yaw, 0, Math.floor(rand() * 8))
    else if (p.kind === 'crane') {
      b.box(DARK, 2, 0.8, 3, { y: 0.3 }).cylinder(STEEL, 0.4, 1.4, { y: 1.1 }, 8).box(0xffbe3d, 0.3, 0.3, 5.5, { y: 2.8, rx: -0.22 }).box(DARK, 0.8, 0.6, 0.9, { y: 3.4, z: 2.7 }).cylinder(STEEL, 0.25, 0.5, { y: 3.7, z: 3.1, rx: Math.PI / 2 }, 8)
    } else if (p.kind === 'crates') for (let i = 0; i < 4; i++) {
      const u = i % 2 ? 0.7 : -0.7, v = i < 2 ? -0.75 : 0.75, h = 0.6 + rand() * 1.1
      b.box(pick([0xc39a63, 0xa97f4c, 0x6d7480]), 1.25, h, 1.3, { x: u, z: v, ry: rand() * 0.2 }).box(shade(TIMBER, 0.8), 1.29, 0.14, 1.34, { x: u, y: h * 0.6, z: v })
    } else if (p.kind === 'wagon') {
      b.box(TIMBER, 1.8, 0.8, 3.4, { y: 0.8 }).cylinder(0xf1e6cc, 1.05, 3, { y: 1.6, z: -1.5, rx: Math.PI / 2, sz: 0.9 }, 12)
      for (const s of [-1, 1]) for (const v of [-1.2, 1.2]) b.cylinder(shade(TIMBER, 0.6), 0.75, 0.2, { x: s * 1.05 - 0.1, y: 0.75, z: v, rz: -Math.PI / 2 }, 12)
    } else if (p.kind === 'rover') {
      b.box(0xc3ccd6, 1.8, 0.6, 2.6, { y: 0.6 }).blob(0x74d6c8, 0.6, { y: 1.4, z: 0.5 }).cylinder(STEEL, 0.05, 1.6, { y: 1.2, z: -0.9 }, 5)
      for (const s of [-1, 1]) for (const v of [-1, 0, 1]) b.cylinder(DARK, 0.45, 0.35, { x: s * 1.05 - 0.17, y: 0.45, z: v, rz: -Math.PI / 2 }, 10)
    } else if (p.kind === 'hearse') {
      b.box(DARK, 1.9, 1, 4.8, { y: 0.45 }).box(0x3d3550, 1.8, 0.9, 3, { y: 1.45, z: -0.6 }).box(GLASS, 1.84, 0.5, 2.2, { y: 1.65, z: -0.6 })
      for (const s of [-1, 1]) for (const v of [-1.6, 1.6]) b.cylinder(DARK, 0.45, 0.35, { x: s * 0.95 - 0.17, y: 0.45, z: v, rz: -Math.PI / 2 }, 10)
    } else { // the water tower
      for (const s of [-1, 1]) for (const v of [-1, 1]) b.box(STEEL, 0.2, 5, 0.2, { x: s * 0.8, z: v * 0.8, rx: -v * 0.05, rz: s * 0.05 })
      b.cylinder(TIMBER, 1.7, 2.6, { y: 5 }, 14).cone(0xc4342f, 2, 1.4, { y: 7.6 }, 14).cylinder(DARK, 1.73, 0.15, { y: 5.6 }, 14).cylinder(DARK, 1.73, 0.15, { y: 6.8 }, 14)
    }
  }
}

/** Everything built, and the names to paint on it. */
export function buildings(kit: Kit): Label[] {
  const labels: Label[] = []
  western(kit, labels, 15, 55, 19, ['HOTEL', 'SALOON', 'SHERIFF'])
  western(kit, labels, 65, 85, 19, ['BANK'])
  western(kit, labels, 15, 55, 49, ['STORE', 'BARBER', 'JAIL'])
  western(kit, labels, 65, 85, 49, ['FEED'])
  door(kit, labels, SCENES[0].colour, 'WESTERN', SCENES[0].door.x, SCENES[0].door.z - 0.2)
  plate(kit, labels, 0, 49, 20, 7.6)
  haunted(kit, labels); door(kit, labels, SCENES[2].colour, 'HAUNTED', SCENES[2].door.x, SCENES[2].door.z - 0.2)
  spaceSet(kit, labels)
  stage(kit, labels, 15, 65, 65, 95, SCENES[3].colour, 3); door(kit, labels, SCENES[3].colour, 'STAGE 4', SCENES[3].door.x, SCENES[3].door.z - 0.3)
  stage(kit, labels, 205, 235, 65, 95, SCENES[4].colour, 4); door(kit, labels, SCENES[4].colour, 'STAGE 5', SCENES[4].door.x, SCENES[4].door.z - 0.3)
  block(kit, labels, 15, 55, 105, 125, 0xc9a25c, 'PROPS'); door(kit, labels, 0xb98a57, 'PROP STORE', STORE.door.x, STORE.door.z - 0.2)
  block(kit, labels, 65, 95, 105, 125, 0xc98fb0, 'WARDROBE'); door(kit, labels, 0xc9608f, 'COSTUMES', WARDROBE.door.x, WARDROBE.door.z - 0.2)
  stage(kit, labels, 105, 125, 105, 125, 0xffbe3d)
  stage(kit, labels, 15, 45, 135, 155, 0x5b86c4)
  block(kit, labels, 55, 95, 135, 155, 0xd9b48c, 'OFFICES')
  block(kit, labels, 105, 135, 135, 155, 0xcfd3d2, 'CANTEEN')
  stage(kit, labels, 145, 185, 135, 155, 0x6f9a6a)
  block(kit, labels, 195, 235, 135, 155, 0x9fb2c4, 'EDIT SUITE')
  carpets(kit, labels); trailerPark(kit, labels); parked(kit)
  return labels
}
