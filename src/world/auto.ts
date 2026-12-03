// The auto-rickshaw: pressed green body, stitched yellow hood, three turned wheels, a driver in khaki.
import * as THREE from 'three'
import { ME } from '../content'
import { head } from './figures'
import { C, Kit, glassMat, oval, paint, shade, uniforms, type V3 } from './kit'
import { KANNADA, signAt } from './signs'

export interface Auto {
  root: THREE.Group
  body: THREE.Group
  front: THREE.Group
  wheels: THREE.Object3D[]
  beam: THREE.Mesh
  brake: THREE.MeshStandardMaterial
}

const RUBBER = '#232839', KHAKI = '#c7a566', SEAT = '#c5362c', SEAT2 = '#a82b23'

function shape(draw: (s: THREE.Shape) => void) {
  const s = new THREE.Shape()
  draw(s)
  return s
}

function wheel() {
  const k = new Kit()
  // Tyre with a rounded shoulder and tread blocks.
  k.turned([[0.22, -0.1, RUBBER], [0.3, -0.118], [0.355, -0.1], [0.378, -0.045], [0.38, 0], [0.378, 0.045], [0.355, 0.1], [0.3, 0.118], [0.22, 0.1]], 0, 0, 0, { seg: 40, smooth: 3 })
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2
    k.box(0.026, 0.085, 0.03, RUBBER, Math.cos(a) * 0.374, (i % 2 ? 0.004 : -0.089), Math.sin(a) * 0.374, { ry: -a, r: 0.006 })
  }
  for (const s of [-1, 1]) {
    k.torus(0.272, 0.016, '#eef0f6', 0, s * 0.112, 0, { rx: Math.PI / 2, seg: 32, s: [1, 1, 0.6] })
    k.torus(0.222, 0.02, C.steel, 0, s * 0.104, 0, { rx: Math.PI / 2, seg: 30, metal: true })
    // Lacquer rings on the hub, then nuts.
    const ring = (r0: number, r1: number, y: number, c: string) => k.turned([[r0, 0, c], [(r0 + r1) / 2, 0.012], [r1, 0]], 0, s * y, 0, { seg: 30, rx: s < 0 ? Math.PI : 0 })
    k.cyl(0.215, 0.215, 0.02, C.turmeric, 0, s * 0.095 - 0.01, 0, { seg: 30 })
    ring(0.2, 0.165, 0.106, C.turmeric); ring(0.165, 0.12, 0.108, C.kumkum); ring(0.12, 0.085, 0.11, C.turmeric)
    k.turned([[0.085, 0, C.steel], [0.078, 0.03], [0.05, 0.05], [0, 0.055]], 0, s * 0.108, 0, { seg: 22, rx: s < 0 ? Math.PI : 0, metal: true })
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; k.cyl(0.016, 0.016, 0.03, C.steel, Math.cos(a) * 0.143, s * 0.116 - 0.015, Math.sin(a) * 0.143, { seg: 6, metal: true }) }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; k.ball(0.02, RUBBER, Math.cos(a) * 0.19, s * 0.104, Math.sin(a) * 0.19, { seg: 8, s: [1, 0.4, 1] }) }
  }
  k.cyl(0.21, 0.21, 0.18, C.ink, 0, -0.09, 0, { seg: 26 })
  const inner = k.build(false)
  inner.rotation.z = Math.PI / 2
  const cast = new Kit()
  cast.cyl(0.38, 0.38, 0.2, RUBBER, 0, -0.1, 0, { seg: 14 })
  inner.add(cast.build(true, shade))
  const g = new THREE.Group()
  g.add(inner)
  return g
}

export function buildAuto(): Auto {
  const root = new THREE.Group(), body = new THREE.Group(), front = new THREE.Group()
  root.add(body)
  const green = C.parrot, yellow = C.turmeric, deep = '#176b46'

  // Authored with x pointing forward, then turned so the auto faces +z.
  const shell = (k: Kit) => k.at(0, 0, 0, -Math.PI / 2, () => {
    /* ---- shell ---- */
    // Under-tray, narrow enough to leave room for the back wheels.
    k.loft([oval(-1.5, 0.5, 0.36, 0.62, 5), oval(-1.4, 0.56, 0.3, 0.64, 6), oval(-0.46, 0.56, 0.3, 0.6, 6), oval(-0.36, 0.72, 0.3, 0.52, 7), oval(0.6, 0.72, 0.32, 0.48, 7), oval(0.8, 0.66, 0.36, 0.5, 6)], C.ink)
    k.box(1.1, 0.05, 1.34, '#4b4f63', 0.14, 0.47, 0, { r: 0.02 })
    for (let i = 0; i < 6; i++) k.box(1.0, 0.02, 0.05, '#6a6f86', 0.16, 0.52, -0.5 + i * 0.2, { r: 0.008 })
    // Boot
    k.loft([oval(-1.1, 0.75, 0.56, 1.0, 7), oval(-1.3, 0.775, 0.4, 1.01, 7), oval(-1.46, 0.77, 0.36, 0.99, 6), oval(-1.535, 0.73, 0.4, 0.95, 5), oval(-1.55, 0.6, 0.48, 0.87, 4)], green)
    // Side panels with the open doorway and the wheel arch cut out
    const side = shape((s) => {
      s.moveTo(-1.42, 0.38); s.lineTo(-1.5, 0.6); s.lineTo(-1.49, 1.0); s.lineTo(-0.62, 1.0)
      s.bezierCurveTo(-0.3, 1.0, -0.34, 0.5, -0.02, 0.5)
      s.lineTo(0.42, 0.5); s.bezierCurveTo(0.6, 0.5, 0.62, 0.72, 0.66, 1.17)
      s.lineTo(0.72, 1.17); s.quadraticCurveTo(0.86, 1.12, 0.86, 0.88); s.lineTo(0.85, 0.52); s.quadraticCurveTo(0.84, 0.36, 0.7, 0.35); s.lineTo(-0.44, 0.35)
      s.absarc(-0.92, 0.36, 0.48, 0, Math.PI, false); s.closePath()
    })
    for (const z of [-0.755, 0.755]) {
      const o = Math.sign(z)
      k.extrude(side, 0.08, green, 0, 0, z, { bevel: 0.03, curve: 22 })
      // Rolled edge round the doorway
      k.tube([[-1.46, 1.02, z], [-0.64, 1.02, z], [-0.4, 0.86, z], [-0.26, 0.6, z], [-0.02, 0.51, z], [0.4, 0.51, z], [0.58, 0.66, z], [0.65, 1.16, z]], 0.026, deep, { steps: 50 })
      // Wheel arch lip
      k.torus(0.48, 0.035, deep, -0.92, 0.36, z + o * 0.02, { arc: Math.PI, seg: 26 })
      // Painted coach lines
      k.tube([[-1.44, 0.9, z + o * 0.042], [-1.0, 0.91, z + o * 0.046], [-0.6, 0.91, z + o * 0.044], [-0.46, 0.84, z + o * 0.042]], 0.014, yellow, { steps: 20, sides: 6 })
      k.tube([[-0.28, 0.43, z + o * 0.042], [0.62, 0.43, z + o * 0.042]], 0.014, yellow, { steps: 4, sides: 6 })
      k.tube([[-0.28, 0.395, z + o * 0.042], [0.62, 0.395, z + o * 0.042]], 0.009, C.white, { steps: 4, sides: 6 })
      // A painted lotus by the boot
      for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; k.ball(0.06, i % 2 ? C.rose : C.white, -1.33 + Math.sin(a) * 0.06, 0.74 + Math.cos(a) * 0.045, z + o * 0.042, { s: [0.5, 1.1, 0.16], rz: -a, seg: 10 }) }
      k.ball(0.022, yellow, -1.33, 0.72, z + o * 0.05, { seg: 8, s: [1, 1, 0.4] })
      // Mudflap, side step, reflector
      k.box(0.03, 0.26, 0.24, RUBBER, -1.42, 0.12, o * 0.66, { r: 0.01, rz: -0.14 })
      k.ball(0.035, C.orange, 0.5, 0.415, z + o * 0.04, { s: [1.6, 1, 0.4], seg: 10 })
      k.tube([[-0.26, 0.31, z], [0.6, 0.31, z]], 0.028, C.steel, { metal: true, steps: 4 })
    }
    // Cowl
    k.loft([oval(0.6, 0.74, 0.36, 1.16, 7), oval(0.7, 0.755, 0.37, 1.19, 6), oval(0.88, 0.75, 0.42, 1.2, 4.6), oval(1.06, 0.715, 0.5, 1.17, 3.8), oval(1.22, 0.65, 0.555, 1.1, 3.3), oval(1.36, 0.55, 0.6, 1.02, 2.9), oval(1.46, 0.42, 0.645, 0.95, 2.6), oval(1.52, 0.26, 0.69, 0.89, 2.3), oval(1.535, 0.08, 0.75, 0.83, 2)], green)
    // Chrome whiskers and a painted band on the nose
    for (const o of [-1, 1]) {
      k.tube([[1.52, 0.8, o * 0.22], [1.44, 0.82, o * 0.43], [1.3, 0.84, o * 0.585], [1.1, 0.86, o * 0.7], [0.9, 0.87, o * 0.755]], 0.018, C.steel, { metal: true, steps: 26 })
      k.tube([[1.42, 0.7, o * 0.44], [1.28, 0.69, o * 0.585], [1.08, 0.67, o * 0.695], [0.9, 0.65, o * 0.752]], 0.016, yellow, { steps: 22, sides: 6 })
      // Indicators
      k.turned([[0.085, 0, C.steel], [0.09, 0.03], [0.075, 0.05]], 1.29, 0.965, o * 0.5, { rz: -1.1, ry: -o * 0.6, metal: true, seg: 18 })
      k.ball(0.07, C.orange, 1.33, 0.985, o * 0.515, { seg: 14, s: [0.8, 1, 1] })
      // Mirrors
      k.tube([[0.92, 1.17, o * 0.68], [1.0, 1.3, o * 0.84], [0.98, 1.4, o * 0.95]], 0.016, RUBBER, { steps: 12 })
      k.ball(0.1, RUBBER, 0.98, 1.43, o * 0.97, { s: [0.4, 1, 1.3], seg: 16 }); k.ball(0.086, C.steel, 0.958, 1.43, o * 0.97, { s: [0.3, 1, 1.3], seg: 16, metal: true })
    }
    // Headlamp bezel
    k.turned([[0.15, -0.1, C.ink], [0.2, -0.02], [0.2, -0.02, C.steel], [0.225, 0.02], [0.215, 0.06], [0.18, 0.07], [0.17, 0.04]], 1.53, 0.8, 0, { rz: -Math.PI / 2, seg: 34, metal: true })
    k.torus(0.235, 0.03, deep, 1.555, 0.805, 0, { ry: Math.PI / 2, arc: Math.PI, seg: 26 })
    // Horn grille and bumper
    for (let i = 0; i < 4; i++) k.box(0.03, 0.018, 0.34 - i * 0.03, C.ink, 1.44 - i * 0.012, 0.6 - i * 0.034, 0, { r: 0.006 })
    k.tube([[1.18, 0.5, -0.64], [1.42, 0.46, -0.56], [1.58, 0.45, -0.3], [1.61, 0.45, 0], [1.58, 0.45, 0.3], [1.42, 0.46, 0.56], [1.18, 0.5, 0.64]], 0.04, RUBBER, { steps: 40, sides: 10 })
    k.tube([[1.2, 0.555, -0.63], [1.42, 0.52, -0.54], [1.57, 0.51, -0.3], [1.595, 0.51, 0], [1.57, 0.51, 0.3], [1.42, 0.52, 0.54], [1.2, 0.555, 0.63]], 0.018, C.steel, { steps: 40, metal: true })

    /* ---- hood ---- */
    const prof = new THREE.SplineCurve(([[0.95, 1.79], [0.9, 1.93], [0.7, 2.06], [0.24, 2.125], [-0.4, 2.135], [-0.98, 2.085], [-1.34, 1.93], [-1.51, 1.63], [-1.53, 1.28], [-1.5, 0.98]] as const).map(([x, y]) => new THREE.Vector2(x, y)))
    const hood = (u: number, v: number, lift = 0): V3 => {
      const p = prof.getPoint(u), t = prof.getTangent(u)
      // Outward normal of the profile, then a roll-off towards both sides.
      const nx = t.y, ny = -t.x, w = v * 2 - 1, drop = 0.13 * Math.abs(w) ** 5 - lift
      return [p.x - nx * drop, p.y - ny * drop, w * 0.81]
    }
    k.sheet((u, v) => hood(u, v), 46, 22, 0.035, yellow, '#b98d2c')
    // Stitched seams over the hood bows
    for (const u of [0.2, 0.4, 0.58]) k.tube(Array.from({ length: 11 }, (_, i) => hood(u, i / 10, 0.004)), 0.016, '#cf951a', { steps: 30, sides: 6 })
    // Piping round the mouth of the hood
    k.tube(Array.from({ length: 11 }, (_, i) => hood(0.005, i / 10, 0.005)), 0.03, RUBBER, { steps: 30 })
    for (const v of [0, 1]) k.tube(Array.from({ length: 20 }, (_, i) => hood(i / 19, v, 0)), 0.022, RUBBER, { steps: 60 })
    // Canvas quarters, curved on the open edge
    for (const z of [-0.79, 0.79]) {
      const o = Math.sign(z)
      k.extrude(shape((s) => {
        s.moveTo(-1.47, 1.0); s.lineTo(-1.5, 1.3); s.quadraticCurveTo(-1.48, 1.68, -1.3, 1.86); s.quadraticCurveTo(-1.18, 1.97, -0.96, 1.98); s.lineTo(-0.6, 2.0)
        s.bezierCurveTo(-0.86, 1.7, -0.84, 1.3, -0.56, 1.0); s.closePath()
      }), 0.05, yellow, 0, 0, z, { bevel: 0.018, curve: 20 })
      k.tube([[-0.58, 2.0, z], [-0.78, 1.72, z], [-0.8, 1.4, z], [-0.7, 1.16, z], [-0.55, 1.01, z]], 0.024, RUBBER, { steps: 30 })
      // Roll-up straps
      for (const x of [-1.26, -1.06]) k.box(0.05, 0.3, 0.012, '#8d6a1c', x, 1.06, z + o * 0.028, { r: 0.005 })
      // Posts and rails
      k.tube([[-0.14, 0.52, z * 0.965], [-0.13, 1.3, z * 0.965], [-0.14, 2.03, z * 0.94]], 0.026, C.steel, { metal: true, steps: 10 })
      k.tube([[0.8, 1.16, z * 0.94], [0.9, 1.5, z * 0.96], [0.88, 1.84, z * 0.97]], 0.03, RUBBER, { steps: 14 })
    }
    // Grab rails on the closed side, and one behind the driver
    for (const y of [0.78, 0.96]) k.tube([[-0.52, y, 0.755], [-0.14, y, 0.76]], 0.016, C.steel, { metal: true, steps: 4 })
    k.tube([[-0.14, 1.02, -0.74], [-0.14, 1.02, 0.74]], 0.022, C.steel, { metal: true, steps: 4 })
    // Marigold fringe inside the mouth of the hood
    k.beads([[0.86, 1.84, -0.66], [0.84, 1.79, -0.34], [0.84, 1.83, 0], [0.84, 1.79, 0.34], [0.86, 1.84, 0.66]], 0.04, [C.orange, C.turmeric], 24)

    /* ---- windscreen ---- */
    const frame: V3[] = [[1.0, 1.175, -0.52], [0.995, 1.19, -0.6], [0.985, 1.24, -0.655], [0.965, 1.34, -0.67], [0.91, 1.64, -0.67], [0.895, 1.72, -0.65], [0.885, 1.765, -0.58], [0.88, 1.78, -0.46], [0.875, 1.79, 0], [0.88, 1.78, 0.46], [0.885, 1.765, 0.58], [0.895, 1.72, 0.65], [0.91, 1.64, 0.67], [0.965, 1.34, 0.67], [0.985, 1.24, 0.655], [0.995, 1.19, 0.6], [1.0, 1.175, 0.52], [1.005, 1.17, 0]]
    k.tube(frame, 0.024, RUBBER, { closed: true, steps: 80 })
    k.tube([[1.02, 1.18, 0.1], [0.985, 1.4, -0.06], [0.955, 1.56, -0.12]], 0.012, C.ink, { steps: 10 }); k.box(0.02, 0.34, 0.02, C.ink, 0.965, 1.36, -0.15, { rz: 0.18, rx: -0.32, r: 0.006 })

    /* ---- inside ---- */
    for (let i = 0; i < 6; i++) {
      const z = -0.55 + i * 0.22, c = i % 2 ? SEAT : SEAT2
      k.box(0.6, 0.22, 0.215, c, -0.84, 0.58, z, { r: 0.08 })
      k.box(0.18, 0.62, 0.215, c, -1.2, 0.76, z, { r: 0.08, rz: 0.14 })
    }
    k.box(0.5, 0.06, 1.3, C.ink, -0.84, 0.52, 0, { r: 0.02 })
    k.box(0.4, 0.14, 0.62, C.ink, 0.14, 0.64, 0, { r: 0.06 }); k.box(0.34, 0.14, 0.4, C.ink, 0.14, 0.5, 0, { r: 0.04 })
    k.box(0.1, 0.24, 0.56, C.ink, -0.06, 0.78, 0, { r: 0.05, rz: 0.1 })
    // Dash, meter and handlebar
    k.box(0.16, 0.16, 1.36, C.ink, 0.66, 1.03, 0, { r: 0.05 })
    k.box(0.16, 0.22, 0.24, C.kumkum, 0.66, 1.2, 0.46, { r: 0.03 }); k.box(0.02, 0.09, 0.19, C.ink, 0.575, 1.26, 0.46, { r: 0.01 })
    for (let i = 0; i < 4; i++) k.box(0.02, 0.055, 0.03, '#ff5a4a', 0.568, 1.278, 0.4 + i * 0.042, { r: 0.004, glow: true })
    k.beads([[0.7, 1.22, -0.6], [0.72, 1.24, -0.2], [0.7, 1.22, 0.26]], 0.045, [C.orange, C.turmeric, C.orange, '#fffdf4'], 17)
    // A little brass lamp on the dash
    k.turned([[0.09, 0, C.brass], [0.07, 0.02], [0.025, 0.05], [0.03, 0.12], [0.08, 0.15], [0.1, 0.19], [0.05, 0.19], [0.02, 0.24], [0, 0.27]], 0.74, 1.19, -0.12, { metal: true, seg: 18 })
    k.tube([[0.5, 0.94, -0.42], [0.56, 1.0, -0.3], [0.62, 1.02, -0.14], [0.62, 1.02, 0.14], [0.56, 1.0, 0.3], [0.5, 0.94, 0.42]], 0.026, C.steel, { metal: true, steps: 30 })
    for (const o of [-1, 1]) {
      k.tube([[0.53, 0.97, o * 0.36], [0.47, 0.91, o * 0.48]], 0.04, RUBBER, { steps: 4, sides: 10 })
      k.tube([[0.58, 1.03, o * 0.28], [0.56, 0.98, o * 0.46]], 0.012, C.steel, { steps: 6, metal: true })
    }
    k.cyl(0.04, 0.05, 0.56, C.grey, 0.68, 0.48, 0, { rz: 0.14 })

    /* ---- driver ---- */
    k.at(0.14, 0.74, 0, Math.PI / 2, () => {
      k.turned([[0, 0, '#3d4560'], [0.2, 0.01], [0.245, 0.1], [0.245, 0.1, C.ink], [0.24, 0.14], [0.24, 0.14, KHAKI], [0.235, 0.3], [0.19, 0.5], [0.09, 0.58]], 0, 0, 0, { seg: 26, smooth: 4 })
      for (let i = 0; i < 3; i++) k.ball(0.014, C.white, 0, 0.22 + i * 0.1, 0.238 - i * 0.012, { seg: 6 })
      k.box(0.1, 0.1, 0.03, '#b3925a', 0.1, 0.32, 0.2, { r: 0.01, ry: 0.4 })
      for (const s of [-1, 1]) {
        k.box(0.13, 0.04, 0.06, '#b3925a', s * 0.07, 0.555, 0.07, { r: 0.015, rz: -s * 0.5, rx: 0.4 })
        // Arms reach the grips.
        k.tube([[s * 0.17, 0.47, 0.02], [s * 0.32, 0.3, 0.12], [s * 0.42, 0.21, 0.27]], 0.062, KHAKI, { steps: 14, sides: 10 })
        k.ball(0.06, C.skin, s * 0.42, 0.205, 0.335, { seg: 12 })
        k.tube([[s * 0.12, 0.05, 0.1], [s * 0.15, 0.04, 0.34], [s * 0.14, -0.2, 0.4]], 0.075, '#3d4560', { steps: 14, sides: 10 })
        k.ball(0.075, C.ink, s * 0.14, -0.22, 0.44, { seg: 10, s: [0.9, 0.6, 1.4] })
      }
      k.torus(0.1, 0.03, C.kumkum, 0, 0.575, 0, { rx: Math.PI / 2, seg: 18 })
      head(k, 0.585, 'man', C.kumkum, 0.185)
    })

    /* ---- back ---- */
    for (let i = 0; i < 4; i++) k.box(0.03, 0.03, 0.62, C.ink, -1.545, 0.8 + i * 0.045, 0, { r: 0.01 })
    k.tube([[-1.3, 0.36, -0.78], [-1.54, 0.36, -0.68], [-1.63, 0.36, -0.3], [-1.63, 0.36, 0.3], [-1.54, 0.36, 0.68], [-1.3, 0.36, 0.78]], 0.045, RUBBER, { steps: 40, sides: 10 })
    for (const z of [-0.56, 0.56]) {
      k.turned([[0.1, 0, C.steel], [0.125, 0.02], [0.115, 0.05]], -1.53, 0.7, z, { rz: Math.PI / 2, metal: true, seg: 24 })
      k.ball(0.06, C.orange, -1.55, 0.86, z, { s: [0.5, 1, 1], seg: 12 })
    }
    k.box(0.02, 0.26, 0.92, C.steel, -1.555, 0.49, 0, { r: 0.02, metal: true })
    k.tube([[-1.2, 0.3, 0.36], [-1.5, 0.27, 0.36], [-1.66, 0.25, 0.36]], 0.045, C.steel, { metal: true, steps: 10, sides: 12 })
    k.ball(0.03, C.ink, -1.67, 0.25, 0.36, { seg: 8, s: [0.4, 1, 1] })
    // Lemon and chillies, for luck
    k.cyl(0.008, 0.008, 0.24, C.ink, -1.68, 0.2, -0.46)
    k.ball(0.062, '#c9d64a', -1.68, 0.2, -0.46, { seg: 12, s: [0.9, 1.1, 0.9] })
    for (let i = 0; i < 5; i++) k.tube([[-1.68, 0.14, -0.46 + (i - 2) * 0.015], [-1.69, 0.06, -0.46 + (i - 2) * 0.04], [-1.67, 0.0, -0.46 + (i - 2) * 0.05]], 0.014, i % 2 ? C.leaf : C.parrot, { steps: 6, sides: 5 })
  })
  const k = new Kit(), cast = new Kit(1)
  shell(k); shell(cast)
  body.add(k.build(false, paint), cast.build(true, shade))

  // Windscreen glass
  const ws = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.6), glassMat)
  ws.position.set(0, 1.475, 0.945); ws.rotation.x = -0.2
  body.add(ws)
  signAt(body, 'ನಮ್ಮ ಬೆಂಗಳೂರು', 0.98, 0.15, [0, 1.95, 0.935], { rx: -0.42, bg: C.kumkum, fg: C.white, radius: 0.03, px: 240, font: KANNADA, weight: 700 })

  // Rear: window, slogan, plate
  const win = new Kit()
  win.box(0.86, 0.25, 0.03, C.ink, 0, 1.63, -1.515, { r: 0.1, rx: -0.2 })
  body.add(win.build(false))
  const back = { ry: Math.PI, bg: null, fg: C.indigo, px: 200 }
  signAt(body, ME.slogan[0], 1.26, 0.23, [0, 1.41, -1.56], back)
  signAt(body, ME.slogan[1], 1.26, 0.23, [0, 1.19, -1.556], back)
  signAt(body, ME.plate, 0.86, 0.19, [0, 0.62, -1.575], { ry: Math.PI, bg: C.turmeric, fg: C.ink, px: 220, radius: 0.03 })
  signAt(body, ME.plate, 0.56, 0.12, [0, 0.46, 1.655], { bg: C.turmeric, fg: C.ink, px: 220, radius: 0.03 })

  // Lamps
  const brake = new THREE.MeshStandardMaterial({ color: '#a3161f', emissive: '#ff2a2a', emissiveIntensity: 0.2, roughness: 0.25 })
  for (const x of [-0.56, 0.56]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.108, 20, 14), brake)
    l.scale.z = 0.45; l.position.set(x, 0.7, -1.555); body.add(l)
  }
  const lens = new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#ffe9a8', emissiveIntensity: 0.4, roughness: 0.15 })
  lens.onBeforeCompile = (s) => {
    s.uniforms.uNight = uniforms.night
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= 1.0 + uNight * 5.0;')
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.172, 26, 14), lens)
  lamp.scale.z = 0.36; lamp.position.set(0, 0.8, 1.575); body.add(lamp)

  // Soft light pool, so the beam reads even from above.
  const beam = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 13).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: uniforms.night },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; uniform float uNight; void main(){ float d=1.-vUv.y; float w=mix(.5,.12,d); float x=abs(vUv.x-.5); float a=smoothstep(w,w*.2,x)*smoothstep(0.,.5,d)*smoothstep(1.,.75,d); gl_FragColor=vec4(1.,.88,.6,a*.34*uNight); }',
    }),
  )
  beam.position.set(0, 0.16, 7.6); beam.rotation.y = Math.PI
  root.add(beam)

  // Wheels
  const wheels: THREE.Object3D[] = []
  for (const x of [-0.69, 0.69]) {
    const w = wheel(); w.position.set(x, 0.39, -0.92); root.add(w); wheels.push(w)
  }
  const fw = wheel()
  const fork = new Kit()
  for (const x of [-0.17, 0.17]) fork.tube([[x, 0.02, 0], [x, 0.3, -0.06], [x * 0.8, 0.62, -0.14]], 0.03, C.steel, { metal: true, steps: 10 })
  // Mudguard, curved in both directions
  fork.sheet((u, v) => {
    const a = -0.35 + u * 2.75, w = v * 2 - 1, r = 0.475 - 0.05 * w * w
    return [w * 0.17, Math.sin(a) * r, Math.cos(a) * r]
  }, 24, 10, 0.02, C.parrot, C.ink)
  front.position.set(0, 0.39, 1.12); front.add(fw, fork.build(false, paint)); root.add(front); wheels.push(fw)

  return { root, body, front, wheels, beam, brake }
}
