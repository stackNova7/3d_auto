// Loose toys: the name, cones, barricades, coconuts. Drive into them.
import * as THREE from 'three'
import glyphs from './letters.json'
import { C, Kit, rng } from './kit'
import { ROUND } from './layout'
import { signAt } from './signs'

interface Toy {
  obj: THREE.Object3D
  home: THREE.Vector3
  homeQ: THREE.Quaternion
  vel: THREE.Vector3
  spin: THREE.Vector3
  /** Collision radius, standing half-height, lying half-height. */
  r: number; hy: number; hx: number
  mass: number
  awake: boolean
  moved: number
  floor: number
}

type Cmd = [string, ...number[]]

function letterShapes(ch: string) {
  const path = new THREE.ShapePath()
  for (const [op, ...n] of (glyphs as unknown as Record<string, { d: Cmd[] }>)[ch].d) {
    if (op === 'M') path.moveTo(n[0], n[1])
    else if (op === 'L') path.lineTo(n[0], n[1])
    else if (op === 'Q') path.quadraticCurveTo(n[0], n[1], n[2], n[3])
    else if (op === 'C') path.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5])
  }
  return path.toShapes()
}

const up = new THREE.Vector3(0, 1, 0)
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), q = new THREE.Quaternion()

export class Toys {
  group = new THREE.Group()
  list: Toy[] = []
  onHit: (force: number) => void = () => undefined

  constructor() {
    this.letters()
    this.cones()
  }

  private add(obj: THREE.Object3D, x: number, y: number, z: number, ry: number, r: number, hy: number, hx: number, mass: number, floor = 0) {
    obj.position.set(x, y, z)
    obj.rotation.y = ry
    this.group.add(obj)
    this.list.push({ obj, home: obj.position.clone(), homeQ: obj.quaternion.clone(), vel: new THREE.Vector3(), spin: new THREE.Vector3(), r, hy, hx, mass, awake: false, moved: 0, floor })
  }

  /** The name, as a row of lacquered blocks on the roundabout. */
  private letters() {
    const colors = [C.kumkum, C.turmeric, C.parrot, C.blue, C.pinkDeep, C.orange, C.violet, C.teal]
    const row = (word: string, em: number, z: number, y: number, from: number) => {
      const g = glyphs as unknown as Record<string, { w: number }>
      const track = 0.04
      const width = [...word].reduce((s, c) => s + g[c].w + track, -track) * em
      let x = -width / 2
      ;[...word].forEach((ch, i) => {
        const w = g[ch].w * em
        const geo = new THREE.ExtrudeGeometry(letterShapes(ch), { depth: 0.16, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.025, bevelSegments: 3, curveSegments: 8 })
        geo.translate(-g[ch].w / 2, -0.32, -0.08)
        geo.scale(em, em, em)
        // Painted face, bare wood sides.
        const mats = [
          new THREE.MeshStandardMaterial({ color: colors[(from + i) % colors.length], roughness: 0.32, envMapIntensity: 0.7, emissive: colors[(from + i) % colors.length], emissiveIntensity: 0.08 }),
          new THREE.MeshStandardMaterial({ color: C.wood, roughness: 0.55 }),
        ]
        const m = new THREE.Mesh(geo, mats)
        m.castShadow = true; m.receiveShadow = true
        this.add(m, x + w / 2, y + 0.33 * em, z, 0, w * 0.46, 0.33 * em, 0.12 * em, 2.2, 0.28)
        x += w + track * em
      })
    }
    const base = new Kit()
    base.box(15.8, 2.3, 2.2, C.indigo, 0, 0.28, -2.4, { r: 0.25 })
    base.box(16, 0.2, 2.4, C.turmeric, 0, 2.45, -2.4, { r: 0.08 })
    base.box(16, 0.2, 2.4, C.kumkum, 0, 0.6, -2.4, { r: 0.08 })
    this.group.add(base.build())
    row('DEEPAK', 4.1, -2.4, 2.65, 0)
    row('KUMAR', 4.1, 2.6, 0.28, 3)
  }

  private cones() {
    const rand = rng(31)
    const cone = () => {
      const k = new Kit()
      k.box(0.86, 0.12, 0.86, C.ink, 0, -0.5, 0, { r: 0.05 })
      k.turned([[0.36, -0.38, C.orange], [0.28, -0.1], [0.28, -0.1, C.white], [0.2, 0.14], [0.2, 0.14, C.orange], [0.09, 0.48], [0, 0.5]])
      return k.build()
    }
    const barricade = () => {
      const k = new Kit()
      for (const s of [-1, 1]) { k.box(0.14, 1.5, 0.9, C.turmeric, s * 1.1, -0.75, 0, { r: 0.04 }) }
      for (let i = 0; i < 3; i++) k.box(2.4, 0.34, 0.12, i % 2 ? C.white : C.turmeric, 0, -0.5 + i * 0.42, 0, { r: 0.04 })
      const g = k.build()
      signAt(g, 'Go slow', 1.5, 0.32, [0, 0.09, 0.075], { bg: null, fg: C.indigo }); signAt(g, 'Go slow', 1.5, 0.32, [0, 0.09, -0.075], { bg: null, fg: C.indigo, ry: Math.PI })
      return g
    }
    const ball = (c: string, r: number) => { const k = new Kit(); k.ball(r, c); k.torus(r * 0.98, r * 0.1, C.white, 0, 0, 0, { rx: Math.PI / 2, seg: 20 }); return k.build() }
    const top = () => {
      const k = new Kit()
      k.turned([[0, -0.7, C.wood], [0.1, -0.5], [0.5, 0], [0.62, 0.2], [0.62, 0.2, C.kumkum], [0.6, 0.35], [0.6, 0.35, C.turmeric], [0.45, 0.5], [0.45, 0.5, C.parrot], [0.14, 0.6], [0.12, 0.9], [0, 0.92]])
      return k.build()
    }
    // Road works on two corners, skittles on the west road.
    for (let i = 0; i < 5; i++) this.add(cone(), 42.6 - i * 1.5, 0.56, -33.2 + i * 0.4, 0, 0.5, 0.5, 0.36, 0.5)
    this.add(barricade(), -50.6, 0.82, -12, Math.PI / 2 + 0.2, 1.1, 0.75, 0.3, 1.1)
    this.add(barricade(), -50.8, 0.82, -15, Math.PI / 2 - 0.15, 1.1, 0.75, 0.3, 1.1)
    this.add(barricade(), 15, 0.82, 38.6, 0.1, 1.1, 0.75, 0.3, 1.1)
    for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) {
      const k = new Kit()
      const c = [C.kumkum, C.turmeric, C.parrot, C.blue][r]
      k.turned([[0.3, -0.8, c], [0.4, -0.4], [0.36, 0], [0.18, 0.3], [0.18, 0.3, C.white], [0.18, 0.42], [0.18, 0.42, c], [0.26, 0.62], [0.18, 0.78], [0, 0.8]])
      this.add(k.build(), -14 - r * 1 + (rand() - 0.5) * 0.05, 0.82, 25 + (i - r / 2) * 1.1, 0, 0.4, 0.8, 0.34, 0.6)
    }
    for (const [x, z, c, r] of [[-11, 20, C.pinkDeep, 0.7], [-20, 27, C.teal, 0.9], [9, 12, C.orange, 0.6], [56, -33, C.violet, 0.8]] as const) this.add(ball(c, r), x, r, z, 0, r, r, r, 0.7)
    for (const [x, z] of [[-17, 19], [35, 14], [-55, 30], [12, -44]]) this.add(top(), x, 0.7, z, 0, 0.6, 0.7, 0.5, 0.8)
  }

  /** Push whatever the auto touches. Returns the strongest bump. */
  hit(pos: THREE.Vector3, vel: THREE.Vector3, radius: number) {
    let bump = 0
    const speed = Math.hypot(vel.x, vel.z)
    for (const t of this.list) {
      const dx = t.obj.position.x - pos.x, dz = t.obj.position.z - pos.z
      const d = Math.hypot(dx, dz), reach = t.r + radius
      if (d > reach || t.obj.position.y > 2.6) continue
      const nx = dx / (d || 1), nz = dz / (d || 1)
      const into = Math.max(0, vel.x * nx + vel.z * nz)
      t.obj.position.x += nx * (reach - d) * 0.6
      t.obj.position.z += nz * (reach - d) * 0.6
      if (into > 0.4) {
        const p = (into * 1.15 + 0.6) / Math.sqrt(t.mass)
        t.vel.x += (nx * 0.8 + (vel.x / (speed || 1)) * 0.5) * p
        t.vel.z += (nz * 0.8 + (vel.z / (speed || 1)) * 0.5) * p
        t.vel.y += Math.min(7, into * 0.42) / Math.sqrt(t.mass)
        t.spin.set(nz * p * 0.5, (Math.random() - 0.5) * p * 0.4, -nx * p * 0.5)
        t.awake = true
        bump = Math.max(bump, into * t.mass)
        this.onHit(into)
      }
    }
    return bump
  }

  step(dt: number, car: THREE.Vector3) {
    for (const t of this.list) {
      if (!t.awake) {
        // Stand back up once nobody is near.
        if (t.moved > 0 && Math.hypot(t.home.x - car.x, t.home.z - car.z) > 34) {
          t.moved += dt
          if (t.moved > 4) { t.obj.position.copy(t.home); t.obj.quaternion.copy(t.homeQ); t.moved = 0 }
        }
        continue
      }
      t.vel.y -= 24 * dt
      t.obj.position.addScaledVector(t.vel, dt)
      const s = t.spin.length()
      if (s > 0.001) t.obj.quaternion.premultiply(q.setFromAxisAngle(tmp.copy(t.spin).divideScalar(s), s * dt))
      tmp.copy(up).applyQuaternion(t.obj.quaternion)
      const tilt = Math.abs(tmp.y)
      const inIsland = Math.hypot(t.obj.position.x, t.obj.position.z) < ROUND - 4
      const floor = (inIsland ? 0.28 : 0.08) + t.hx + (t.hy - t.hx) * tilt * tilt
      if (t.obj.position.y < floor) {
        t.obj.position.y = floor
        if (t.vel.y < -2.5) { t.vel.y *= -0.34; t.spin.multiplyScalar(0.7) } else t.vel.y = 0
        const f = Math.exp(-(t.hx === t.hy ? 0.9 : 3.2) * dt)
        t.vel.x *= f; t.vel.z *= f
        t.spin.multiplyScalar(Math.exp(-2.6 * dt))
        if (t.hx === t.hy) t.spin.set(t.vel.z / t.r, 0, -t.vel.x / t.r)
        else {
          // Settle flat or upright, never balanced on an edge.
          const goal = tilt > 0.82 ? tmp2.set(0, Math.sign(tmp.y), 0) : tmp2.set(tmp.x, 0, tmp.z).normalize()
          q.setFromUnitVectors(tmp, goal)
          t.obj.quaternion.premultiply(new THREE.Quaternion().slerp(q, 1 - Math.exp(-6 * dt)))
        }
        if (t.vel.lengthSq() < 0.02 && t.spin.lengthSq() < 0.05) { t.awake = false; t.moved = 0.001; t.vel.set(0, 0, 0); t.spin.set(0, 0, 0) }
      }
    }
  }
}
