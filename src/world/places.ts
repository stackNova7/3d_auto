// The eight destinations. Each is built facing local +z around its own origin.
import * as THREE from 'three'
import { PLACES, type PlaceId } from '../content'
import type { Tick } from './city'
import { doll, pot } from './figures'
import { railing, tank, tiledRoof, window_ } from './houses'
import { C, dress, glassMat, Kit, lerp, oval, rng, shade, type V3, breathe } from './kit'
import { SPOTS } from './layout'
import { quiet, signAt } from './signs'

type Build = (g: THREE.Group, k: Kit, ticks: Tick[]) => void

const inst = (g: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
  const m = new THREE.InstancedMesh(geo, mat, n)
  m.frustumCulled = false
  g.add(m)
  return m
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), COL = new THREE.Color()
const KN = '"Anek Kn"'
const CREAM = '#f1e4cf', LIT = '#ffdf94'
const FLOWERS = [C.orange, C.turmeric]

/** A round-headed window, facing +z. */
function arched(k: Kit, x: number, y: number, z: number, w: number, h: number, trim: string, lit: string = LIT) {
  const s = (a: number, b: number) => { const p = new THREE.Shape(); p.moveTo(-a, 0); p.lineTo(a, 0); p.lineTo(a, b); p.absarc(0, b, a, 0, Math.PI, false); p.closePath(); return p }
  k.extrude(s(w / 2 + 0.16, h - w / 2), 0.2, trim, x, y - 0.12, z, { bevel: 0.03, curve: 10 })
  k.extrude(s(w / 2, h - w / 2 - 0.1), 0.26, lit, x, y, z, { bevel: 0, curve: 10, glow: true })
  k.box(0.07, h - 0.1, 0.3, trim, x, y, z, { r: 0 }); k.box(w, 0.07, 0.3, trim, x, y + h * 0.5, z, { r: 0 })
  k.box(w + 0.5, 0.12, 0.36, trim, x, y - 0.18, z + 0.06, { r: 0.03 })
}

/** A run of little blocks under a cornice. */
function dentils(k: Kit, x0: number, x1: number, y: number, z: number, color: string, step = 0.42) {
  const n = Math.round((x1 - x0) / step)
  for (let i = 0; i <= n; i++) k.box(step * 0.5, 0.2, 0.24, color, x0 + ((x1 - x0) * i) / n, y, z, { r: 0 })
}

function hedge(k: Kit, x0: number, x1: number, z: number, h = 0.5) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.75))
  for (let i = 0; i <= n; i++) k.clump(h, '#1f6b40', i % 2 ? '#5fb457' : '#7cc25a', x0 + ((x1 - x0) * i) / n, h * 0.6, z, { detail: 2, seed: i, s: [1, 0.85, 0.9] })
}

function bench(k: Kit, x: number, z: number, ry: number) {
  k.at(x, 0, z, ry, () => {
    for (let i = 0; i < 3; i++) k.box(1.8, 0.08, 0.16, C.woodDark, 0, 0.48, -0.2 + i * 0.2, { r: 0.03 })
    for (let i = 0; i < 2; i++) k.box(1.8, 0.16, 0.07, C.woodDark, 0, 0.7 + i * 0.24, -0.34, { r: 0.03, rx: -0.15 })
    for (const s of [-1, 1]) { k.tube([[s * 0.75, 0, 0.24], [s * 0.75, 0.46, 0.2], [s * 0.75, 0.5, -0.24], [s * 0.75, 1.1, -0.38]], 0.04, C.indigo, { steps: 12, sides: 6 }); k.tube([[s * 0.75, 0, -0.3], [s * 0.75, 0.46, -0.24]], 0.04, C.indigo, { steps: 3, sides: 6 }) }
  })
}

const build: Record<PlaceId, Build> = {
  /* A college block with a clock and a lawn. */
  bmsit(g, k, ticks) {
    k.box(26, 0.5, 11, C.stone, 0, 0, 0, { r: 0.1 }); k.box(25, 0.3, 10, '#e2dccf', 0, 0.4, 0, { r: 0.06 })
    k.box(24, 6.4, 8, CREAM, 0, 0.5, -0.5, { r: 0.12 })
    k.box(24.1, 0.9, 8.1, '#c98d6b', 0, 0.5, -0.5, { r: 0.04 })
    for (const y of [3.55, 6.5]) { k.box(24.4, 0.26, 8.4, C.kumkum, 0, y, -0.5, { r: 0.06 }); k.box(24.2, 0.14, 8.2, C.white, 0, y - 0.14, -0.5, { r: 0 }); dentils(k, -11.8, 11.8, y - 0.36, 3.56, C.white) }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const x = s * (4.7 + i * 2.05)
        arched(k, x, 1.15, 3.52, 1.1, 2.0, C.white); window_(k, x, 4.3, 3.52, 1.1, 1.5, C.white, { shade: C.kumkum, grille: false })
      }
      for (let i = 0; i < 5; i++) { const x = s * (3.7 + i * 2.05); k.box(0.34, 5.7, 0.26, C.white, x, 0.7, 3.5, { r: 0.04 }); k.box(0.5, 0.2, 0.36, C.white, x, 6.2, 3.5, { r: 0 }) }
      for (let i = 0; i < 3; i++) k.at(s * 12, 0, -2.6 + i * 2.1, (s * Math.PI) / 2, () => { window_(k, 0, 1.3, 0, 1, 1.5, C.white, { grille: false }); window_(k, 0, 4.3, 0, 1, 1.5, C.white, { grille: false }) })
      // Roof balustrade
      railing(k, s > 0 ? 2.4 : -11.9, s > 0 ? 11.9 : -2.4, 6.76, 3.5, C.white, 0.55)
    }
    // Portico
    for (let i = 0; i < 4; i++) k.box(8.4 - i * 0.5, 0.24, 4.6 - i * 0.6, i % 2 ? '#e2dccf' : C.stone, 0, i * 0.22, 5.2 - i * 0.1, { r: 0.05 })
    for (const x of [-2.9, -1, 1, 2.9]) {
      k.turned([[0.52, 0, C.white], [0.52, 0.2], [0.4, 0.3], [0.46, 0.42], [0.35, 0.52], [0.35, 0.52, C.turmeric], [0.36, 0.72], [0.36, 0.72, C.white], [0.34, 1.6], [0.29, 4.1], [0.29, 4.1, C.turmeric], [0.36, 4.28], [0.36, 4.28, C.white], [0.34, 4.36], [0.52, 4.62], [0.52, 4.76]], x, 0.9, 5.6, { seg: 28 })
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.cyl(0.026, 0.03, 3.3, '#e4e7f0', x + Math.cos(a) * 0.32, 1.7, 5.6 + Math.sin(a) * 0.32, { seg: 4 }) }
    }
    k.box(7.6, 0.6, 3.2, C.white, 0, 5.62, 4.9, { r: 0.06 }); dentils(k, -3.5, 3.5, 5.44, 6.5, C.white, 0.4)
    const ped = new THREE.Shape(); ped.moveTo(-4, 0); ped.lineTo(0, 1.9); ped.lineTo(4, 0); ped.closePath()
    k.extrude(ped, 2.9, C.kumkum, 0, 6.22, 4.9, { bevel: 0.1 })
    const inn = new THREE.Shape(); inn.moveTo(-3, 0); inn.lineTo(0, 1.4); inn.lineTo(3, 0); inn.closePath()
    k.extrude(inn, 0.1, CREAM, 0, 6.36, 6.4, { bevel: 0.02 })
    k.turned([[0, 0, C.brass], [0.42, 0], [0.46, 0.05], [0.4, 0.1], [0.3, 0.06], [0, 0.1]], 0, 6.82, 6.46, { rx: Math.PI / 2, metal: true, seg: 30 })
    arched(k, 0, 0.95, 3.55, 1.9, 3.6, C.indigo, '#7a4526'); k.ball(0.07, C.brass, 0.2, 2.2, 3.74, { metal: true, seg: 8 })
    k.beads([[-1.1, 4.5, 3.86], [-0.5, 4.1, 3.9], [0, 4.35, 3.9], [0.5, 4.1, 3.9], [1.1, 4.5, 3.86]], 0.1, FLOWERS, 21)
    // Clock tower
    k.box(3.6, 4, 3.6, CREAM, 0, 6.8, -0.5, { r: 0.1 })
    for (const a of [-1, 1]) for (const b of [-1, 1]) { k.box(0.44, 4, 0.44, C.white, a * 1.7, 6.8, -0.5 + b * 1.7, { r: 0.04 }); k.turned([[0.26, 0, C.white], [0.3, 0.12], [0.14, 0.24], [0.2, 0.5], [0, 0.86]], a * 1.75, 11.05, -0.5 + b * 1.75, { seg: 16, smooth: 2 }) }
    k.box(4.2, 0.36, 4.2, C.kumkum, 0, 10.7, -0.5, { r: 0.08 }); k.box(4, 0.2, 4, C.white, 0, 10.55, -0.5, { r: 0 })
    k.turned([[1.6, 0, C.white], [1.6, 0.2], [1.5, 0.3], [1.5, 0.3, C.turmeric], [1.52, 0.6], [1.2, 1.3], [0.7, 1.75], [0.7, 1.75, C.kumkum], [0.5, 1.9], [0.5, 2.2], [0.6, 2.3], [0.3, 2.6], [0.12, 2.8], [0.12, 2.8, C.brass], [0.18, 3.0], [0.06, 3.2], [0, 3.8]], 0, 11, -0.5, { seg: 36, smooth: 2 })
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.tube([[Math.cos(a) * 1.53, 11.5, -0.5 + Math.sin(a) * 1.53], [Math.cos(a) * 1.24, 12.3, -0.5 + Math.sin(a) * 1.24], [Math.cos(a) * 0.72, 12.76, -0.5 + Math.sin(a) * 0.72]], 0.045, C.kumkum, { steps: 8, sides: 5 }) }
    k.cyl(1.2, 1.2, 0.14, C.white, 0, 9.0 - 0.07, 1.34, { rx: Math.PI / 2, seg: 40, glow: true })
    k.torus(1.22, 0.1, C.indigo, 0, 9.0, 1.4, { seg: 40 }); k.torus(1.36, 0.05, C.brass, 0, 9.0, 1.38, { seg: 40, metal: true })
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; k.box(i % 3 ? 0.05 : 0.09, i % 3 ? 0.14 : 0.22, 0.05, C.indigo, Math.sin(a) * 1.02, 9.0 + Math.cos(a) * 1.02 - 0.09, 1.44, { rz: -a, r: 0 }) }
    k.ball(0.09, C.kumkum, 0, 9.0, 1.5, { seg: 10 })
    // Lawn, path, name wall and flag
    k.box(3.4, 0.06, 6.4, '#e2dccf', 0, 0, 10.3, { r: 0 })
    for (let i = 0; i < 5; i++) k.box(3.2, 0.03, 0.04, '#c3bba8', 0, 0.05, 8 + i * 1.2, { r: 0 })
    hedge(k, -11.4, -2.4, 7.4); hedge(k, 2.4, 11.4, 7.4)
    for (const x of [-6.2, 6.2]) k.turned([[0.75, 0, C.stone], [0.75, 0.3], [0.55, 0.45], [0.55, 0.45, C.kumkum], [0.52, 1.7], [0.52, 1.7, C.turmeric], [0.7, 1.85], [0.7, 2.05], [0.7, 2.05, C.white], [0.5, 2.2], [0.42, 2.5], [0.2, 2.75], [0, 3]], x, 0, 10.5, { seg: 28, smooth: 2 })
    k.box(11.4, 0.3, 0.9, C.stone, 0, 0, 10.5, { r: 0.05 })
    k.box(11, 1.25, 0.5, C.indigo, 0, 0.25, 10.5, { r: 0.1 }); k.box(11.2, 0.12, 0.6, C.turmeric, 0, 1.46, 10.5, { r: 0.03 })
    signAt(g, 'BMS Institute of Technology and Management', 10.4, 0.98, [0, 0.88, 10.77], { bg: null, fg: C.white, sub: 'Bengaluru', split: 0.62, px: 120 })
    k.cyl(0.05, 0.07, 8, C.steel, -9.4, 0, 9.6, { metal: true, seg: 10 }); k.turned([[0.6, 0, C.stone], [0.5, 0.3], [0.3, 0.5]], -9.4, 0, 9.6, { seg: 20 }); k.ball(0.12, C.brass, -9.4, 8.05, 9.6, { metal: true, seg: 10 })
    ;[['#ff9a3c', 2], [C.white, 1], ['#1f8a4c', 0]].forEach(([c, i]) => k.sheet((u, v) => [-9.36 + u * 2.2, 6.5 + (i as number) * 0.44 + v * 0.44, 9.6 + Math.sin(u * 5) * 0.14 * u], 12, 2, 0.02, c as string))
    for (let i = 0; i < 12; i++) k.box(0.02, 0.17, 0.02, '#1b3f9c', -8.28 + Math.sin((i / 12) * 6.28) * 0.085, 7.1 + Math.cos((i / 12) * 6.28) * 0.085 - 0.02, 9.6 + 0.075, { rz: -(i / 12) * 6.28, r: 0 })
    doll(k, -7.9, 10.6, C.teal, C.white, 0, 1, 'student', 0.5); doll(k, -8.9, 10.9, C.pinkDeep, C.turmeric, 0, 1, 'girl', 0.8); doll(k, 8.1, 10.8, C.orange, C.indigo, 0, 1, 'student', -0.4); doll(k, 0.6, 6.8, C.violet, C.white, 0.5, 1, 'man')
    bench(k, 8.4, 8.6, 0); bench(k, -8, 8.6, 0)
    // Hands show the real time in Bengaluru.
    const hand = (len: number, w: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.06).translate(0, len / 2 - 0.1, 0), new THREE.MeshStandardMaterial({ color: C.ink }))
      m.position.set(0, 9.0, 1.47); g.add(m); return m
    }
    const hr = hand(0.65, 0.12), mn = hand(0.95, 0.08)
    ticks.push(() => {
      const ist = new Date(Date.now() + 330 * 60000)
      const m = ist.getUTCMinutes() + ist.getUTCSeconds() / 60, h = (ist.getUTCHours() % 12) + m / 60
      mn.rotation.z = -(m / 60) * Math.PI * 2; hr.rotation.z = -(h / 12) * Math.PI * 2
    })
  },

  /* A darshini: stand, eat, go. */
  foodwise(g, k, ticks) {
    k.box(12.5, 0.4, 9, C.stone, 0, 0, 0.6, { r: 0.1 })
    // Checked floor
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) k.box(1, 0.04, 0.9, (i + j) % 2 ? '#e9b7a4' : '#fbf5ea', -5.5 + i, 0.39, 2.9 + j * 0.9, { r: 0 })
    k.box(11, 4, 5.6, C.turmeric, 0, 0.3, -1, { r: 0.12 }); k.box(11.1, 1.1, 5.7, C.kumkum, 0, 0.3, -1, { r: 0.04 })
    for (let i = 0; i < 14; i++) for (const s of [-1, 1]) k.box(0.1, 0.5, 0.36, s * i % 2 ? C.white : C.parrot, s * 5.55, 1.5, -3.4 + i * 0.36, { r: 0 })
    k.box(11.5, 0.4, 6.1, C.kumkum, 0, 4.2, -1, { r: 0.08 }); k.box(11.7, 0.14, 6.3, C.turmeric, 0, 4.56, -1, { r: 0.04 })
    // Kitchen behind the counter
    k.box(8.8, 1.9, 0.4, C.indigo, 0, 1.72, 1.7, { r: 0.06 }); k.box(8.5, 1.7, 0.36, '#ffcf7a', 0, 1.82, 1.78, { r: 0.04, glow: true })
    k.box(8.4, 0.08, 0.5, C.woodDark, 0, 2.86, 1.9, { r: 0 })
    for (let i = 0; i < 11; i++) k.turned([[0.12, 0, C.steel], [0.2, 0.1], [0.2, 0.3], [0.13, 0.36], [0.14, 0.42]], -3.9 + i * 0.78, 2.92, 1.95, { seg: 12, metal: true })
    k.box(9.4, 1.3, 1, C.white, 0, 0.35, 2.1, { r: 0.08 })
    for (let i = 0; i < 18; i++) for (let j = 0; j < 2; j++) k.box(0.46, 0.46, 0.06, (i + j) % 2 ? C.parrot : '#f4efe2', -4.37 + i * 0.515, 0.48 + j * 0.52, 2.61, { r: 0 })
    k.box(9.8, 0.16, 1.3, C.steel, 0, 1.62, 2.1, { r: 0.05, metal: true })
    // On the counter: tumblers, a dosa tawa, vadas under glass, steel dabbas
    for (let i = 0; i < 4; i++) { const x = -3.9 + i * 0.6; k.turned([[0.2, 0, C.brass], [0.26, 0.03], [0.28, 0.12], [0.3, 0.14]], x, 1.78, 2.4, { seg: 16, metal: true }); k.turned([[0.11, 0, C.brass], [0.15, 0.32], [0.18, 0.36]], x, 1.84, 2.4, { seg: 16, metal: true }); k.cyl(0.14, 0.14, 0.02, '#8a5a34', x, 2.12, 2.4, { seg: 14 }) }
    k.cyl(0.7, 0.7, 0.07, '#2c2f3a', -1, 1.78, 2.2, { seg: 30 }); k.turned([[0.56, 0, '#e0a850'], [0.5, 0.03], [0, 0.03]], -1, 1.85, 2.2, { seg: 30 }); k.sheet((u, v) => { const a = u * 3.4; return [0.5 + v * 1.1, 1.95 + Math.sin(a) * 0.2, 2.2 + Math.cos(a) * 0.2] }, 14, 2, 0.02, '#dca04a')
    for (let i = 0; i < 9; i++) k.torus(0.13, 0.075, '#b9742f', 2.2 + (i % 3) * 0.36, 1.86 + Math.floor(i / 6) * 0.14, 2.0 + (Math.floor(i / 3) % 2) * 0.34, { rx: Math.PI / 2, seg: 14 })
    for (let i = 0; i < 3; i++) k.turned([[0.3, 0, C.steel], [0.32, 0.5], [0.34, 0.52], [0.2, 0.6], [0.06, 0.62], [0.08, 0.7], [0, 0.72]], 3.6 + (i % 2) * 0.5, 1.78, 2.0 + i * 0.16, { seg: 18, metal: true })
    // Awning: stripes of cloth with a scalloped edge
    for (let i = 0; i < 11; i++) {
      const c = i % 2 ? C.white : C.kumkum
      k.sheet((u, v) => [-5.5 + i + v, 3.98 - u * 0.95 - u * u * 0.12, 1.75 + u * 2.15], 8, 2, 0.06, c)
      k.sheet((u, v) => [-5.5 + i + v, 2.93 - u * 0.4 * Math.sin(Math.PI * (0.08 + v * 0.84)), 3.9 + u * 0.04], 3, 8, 0.05, c)
    }
    for (const x of [-5.3, 5.3]) k.tube([[x, 2.95, 3.86], [x, 2.2, 2.6], [x, 1.9, 1.8]], 0.05, C.indigo, { steps: 8, sides: 6 })
    for (let i = 0; i < 4; i++) { const x = -3.6 + i * 2.4; k.cyl(0.015, 0.015, 0.4, C.ink, x, 2.7, 3.1, { seg: 4 }); k.turned([[0.26, 0, C.parrot], [0.2, 0.14], [0.06, 0.2], [0.04, 0.26]], x, 2.48, 3.1, { seg: 16 }); k.ball(0.11, '#fff1bd', x, 2.47, 3.1, { glow: true, seg: 10 }) }
    // Standing tables
    for (const x of [-4.2, 4.2]) {
      k.turned([[0.62, 0, C.indigo], [0.55, 0.08], [0.14, 0.16], [0.1, 0.3], [0.1, 1.1], [0.3, 1.18]], x, 0.42, 4.4, { seg: 20, smooth: 2 }); k.turned([[0, 0, C.woodDark], [0.92, 0], [0.96, 0.05], [0.92, 0.1], [0, 0.1]], x, 1.6, 4.4, { seg: 30 })
      k.turned([[0.12, 0, C.steel], [0.16, 0.3], [0.18, 0.32]], x + 0.3, 1.7, 4.4, { seg: 14, metal: true }); k.turned([[0.3, 0, C.steel], [0.36, 0.05], [0.34, 0.05], [0, 0.02]], x - 0.3, 1.7, 4.4, { seg: 18, metal: true }); k.ball(0.13, C.white, x - 0.34, 1.76, 4.4, { s: [1, 0.5, 1], seg: 12 }); k.ball(0.13, C.white, x - 0.16, 1.76, 4.5, { s: [1, 0.5, 1], seg: 12 })
    }
    // Gas cylinder, rice sacks, banana bunch
    k.turned([[0.3, 0, C.kumkum], [0.36, 0.08], [0.36, 0.8], [0.26, 1.0], [0.1, 1.06]], 6.0, 0, 2.6, { seg: 20, smooth: 2 }); k.torus(0.18, 0.03, C.kumkum, 6.0, 1.16, 2.6, { rx: Math.PI / 2, seg: 16 })
    for (const [x, z, s] of [[-6.3, 2.2, 1], [-6.2, 3.2, 0.85]]) { k.turned([[0.4, 0, '#e8d6b2'], [0.52, 0.2], [0.48, 0.7], [0.3, 0.9], [0.14, 0.94], [0.24, 1.06], [0, 1.0]], x, 0, z, { seg: 18, smooth: 3, s }) }
    doll(k, -5.3, 5.0, C.parrot, C.turmeric, 0.4, 1, 'man', 0.9); doll(k, -3.1, 4.9, C.violet, C.white, 0.4, 1, 'woman', -0.9); doll(k, 5.3, 5.0, C.pinkDeep, C.white, 0.4, 1, 'student', -0.7)
    doll(k, 0, 1.25, C.white, C.kumkum, 1.1, 0.9, 'peta')
    // A filter coffee the size of the roof
    k.turned([[0, 0, C.brass], [1.9, 0.02], [2.15, 0.14], [2.12, 0.95], [2.3, 1.1], [2.34, 1.18], [2.2, 1.2], [2.0, 1.0], [2.0, 0.3]], -2.6, 4.7, -1.2, { seg: 44, metal: true })
    k.turned([[1.02, 0.2, '#f0c060'], [1.06, 0.6], [1.2, 2.2], [1.24, 2.3], [1.46, 2.5], [1.54, 2.72], [1.46, 2.74], [1.3, 2.5]], -2.6, 4.7, -1.2, { seg: 44, metal: true })
    k.torus(1.1, 0.04, '#c98f2c', -2.6, 5.6, -1.2, { rx: Math.PI / 2, seg: 36, metal: true })
    k.cyl(1.36, 1.3, 0.16, '#7a4a2a', -2.6, 7.16, -1.2, { seg: 34 }); k.clump(1.16, '#e9cfa6', '#fbeedd', -2.6, 7.28, -1.2, { s: [1, 0.2, 1], amp: 0.05, detail: 3 })
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.25 + (i % 4) * 0.22; k.ball(0.08 + (i % 3) * 0.03, '#fff6e8', -2.6 + Math.cos(a) * r, 7.5 - r * 0.07, -1.2 + Math.sin(a) * r, { seg: 8 }) }
    // Idlis on a banana leaf, with chutney
    k.sheet((u, v) => { const w = v * 2 - 1, b = Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.06)) ** 0.5 * 1.25; return [0.6 + u * 4, 4.82 + w * w * 0.14 - Math.sin(u * 3) * 0.05, 0.4 + w * b] }, 16, 6, 0.05, '#4fa858'); k.tube([[0.5, 4.86, 0.4], [4.6, 4.86, 0.4]], 0.05, '#8ccb6a', { steps: 4, sides: 6 })
    for (const [x, z] of [[1.6, 0.6], [2.9, 0.6], [2.2, -0.1]]) k.turned([[0.36, 0, '#fdfbf5'], [0.64, 0.16], [0.56, 0.32], [0, 0.42]], x, 4.86, z, { smooth: 3, seg: 24 })
    k.turned([[0.2, 0, C.steel], [0.36, 0.28], [0.38, 0.3]], 3.9, 4.86, 0.1, { metal: true, seg: 18 }); k.cyl(0.33, 0.3, 0.04, '#cfe3a8', 3.9, 5.08, 0.1, { seg: 16 })
    signAt(g, 'FoodWise', 6.2, 1.7, [2, 6.5, -0.4], { bg: C.parrot, border: C.turmeric, sub: 'ಕಾಫಿ  Coffee, idli, forecasts', subFont: KN, split: 0.62, doubleSided: true })
    k.box(6.5, 2, 0.1, C.turmeric, 2, 5.5, -0.47, { r: 0.05 })
    for (const x of [-0.4, 4.4]) k.cyl(0.08, 0.08, 1.4, C.indigo, x, 4.6, -0.6)
    for (let i = 0; i < 22; i++) k.ball(0.07, '#ffe9a8', -1.1 + i * 0.295, 7.52, -0.44, { glow: true, seg: 8 })
    signAt(g, 'Idli  Vada  Dosa', 2.6, 0.6, [-3.1, 2.5, 2.0], { bg: C.ink, fg: C.turmeric, radius: 0.05 })
    // Steam
    const steam = inst(g, new THREE.SphereGeometry(0.34, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.5, roughness: 1, depthWrite: false }), 9)
    ticks.push((t, _d, still) => {
      for (let i = 0; i < 9; i++) {
        const u = still ? i / 9 : (t * 0.2 + i / 9) % 1
        M.compose(V.set(-2.6 + Math.sin(u * 7 + i) * 0.35, 7.4 + u * 3.2, -1.2 + Math.cos(u * 5 + i) * 0.25), Q.identity(), S.setScalar(Math.sin(u * Math.PI) * (0.6 + u)))
        steam.setMatrixAt(i, M)
      }
      S.set(1, 1, 1)
      steam.instanceMatrix.needsUpdate = true
    })
  },

  /* Lalbagh's glass house, with a leaf being read. */
  leaf(g, k, ticks) {
    k.box(19, 0.5, 9.4, C.stone, 0, 0, 0, { r: 0.1 }); k.box(18.4, 0.12, 8.8, '#e2dccf', 0, 0.46, 0, { r: 0 })
    const R = 3.6, half = 8.6
    for (let i = 0; i <= 8; i++) {
      const x = -half + (i * half * 2) / 8, end = i === 0 || i === 8
      k.torus(R, end ? 0.18 : 0.11, C.white, x, 2.2, 0, { ry: Math.PI / 2, arc: Math.PI, seg: 34 }); if (end) k.torus(R - 0.5, 0.07, C.white, x, 2.2, 0, { ry: Math.PI / 2, arc: Math.PI, seg: 30 })
      for (const z of [-R, R]) k.turned([[0.2, 0, C.white], [0.2, 0.14], [0.12, 0.26], [0.1, 1.5], [0.18, 1.66], [0.18, 1.76]], x, 0.46, z, { seg: 12 })
      if (end) for (let j = -3; j <= 3; j++) { const zz = j * 0.94; k.cyl(0.05, 0.05, Math.sqrt(R * R - zz * zz), C.white, x, 2.2, zz, { seg: 6 }) }
      k.turned([[0.12, 0, C.parrot], [0.2, 0.16], [0.06, 0.36], [0.1, 0.5], [0, 0.8]], x, 2.2 + R, 0, { seg: 12 })
    }
    for (let a = 0; a <= 8; a++) {
      const th = (a / 8) * Math.PI
      k.box(half * 2, 0.1, 0.1, a === 4 ? C.parrot : C.white, 0, 2.2 + Math.sin(th) * R - 0.05, Math.cos(th) * R, { r: 0 })
    }
    for (const z of [-R, R]) { k.box(half * 2, 0.8, 0.3, '#b5623c', 0, 0.46, z, { r: 0.04 }); k.box(half * 2 + 0.2, 0.12, 0.4, C.white, 0, 1.24, z, { r: 0.03 }); for (let i = 0; i < 34; i++) k.box(0.03, 0.8, 0.32, '#9a5232', -half + 0.25 + i * 0.5, 0.46, z, { r: 0 }) }
    // Ironwork scrolls along the eaves
    for (let i = 0; i < 16; i++) { const x = -half + 0.54 + i * 1.07; k.torus(0.2, 0.035, C.parrot, x, 2.05, R + 0.04, { seg: 14 }) }
    // Crossing hall with a raised lantern
    k.torus(2.4, 0.16, C.white, 0, 3.4, R + 1.2, { arc: Math.PI, seg: 30 }); k.torus(1.9, 0.07, C.white, 0, 3.4, R + 1.2, { arc: Math.PI, seg: 26 })
    for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; k.tube([[Math.cos(a) * 1.9, 3.4 + Math.sin(a) * 1.9, R + 1.2], [Math.cos(a) * 2.4, 3.4 + Math.sin(a) * 2.4, R + 1.2]], 0.05, C.white, { steps: 2, sides: 5 }) }
    for (const x of [-2.4, 2.4]) k.turned([[0.36, 0, C.stone], [0.36, 0.3], [0.2, 0.46], [0.2, 0.46, C.white], [0.16, 2.6], [0.26, 2.8], [0.26, 3]], x, 0.4, R + 1.2, { seg: 18 })
    k.turned([[2.1, 0, C.white], [2.1, 0.2], [1.6, 0.4], [1.6, 1.2], [1.85, 1.3], [1.85, 1.3, C.parrot], [1.4, 1.75], [0.7, 2.2], [0.7, 2.2, C.white], [0.5, 2.3], [0.5, 2.7], [0.3, 3.0], [0.1, 3.2], [0.08, 4.0], [0, 4.1]], 0, 5.7, 0, { seg: 8 })
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; k.box(0.7, 0.66, 0.06, '#cfeef5', Math.sin(a) * 1.52, 6.2, Math.cos(a) * 1.52, { ry: a, r: 0, glow: true }) }
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.05, R - 0.05, half * 2, 30, 1, true, -Math.PI / 2, Math.PI), glassMat)
    shell.position.y = 2.2
    // Cylinder axis to x, open half facing down.
    shell.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)))
    g.add(shell)
    // Plants inside: ferns, crotons, hanging pots
    const rand = rng(5)
    for (let i = 0; i < 9; i++) {
      const x = -7.4 + i * 1.85, z = (i % 2 ? 1 : -1) * 1.6
      if (Math.abs(x) < 1.2) continue
      k.turned([[0.46, 0, '#b5623c'], [0.62, 0.56], [0.7, 0.6], [0.7, 0.72], [0.56, 0.72]], x, 0.55, z, { seg: 22 })
      if (i % 3 === 0) { k.clump(0.8, '#1f6b40', C.lime, x, 2, z, { detail: 2, seed: i, s: [0.9, 1.2, 0.9] }); for (let j = 0; j < 10; j++) { const a = j * 2.4; k.ball(0.1, j % 2 ? C.pinkDeep : C.rose, x + Math.cos(a) * 0.72, 1.6 + (j % 5) * 0.25, z + Math.sin(a) * 0.72, { seg: 7 }) } }
      else for (let j = 0; j < 8; j++) {
        const a = j * 0.785 + i, l = 1 + rand() * 0.3, c = i % 2 ? (j % 2 ? '#c94a52' : '#e0a33c') : j % 2 ? C.leaf : C.parrot
        k.sheet((u, v) => { const w = (v * 2 - 1) * 0.2 * Math.sin(Math.PI * (u * 0.9 + 0.1)), r = u * l; return [x + Math.cos(a) * r - Math.sin(a) * w, 1.25 + 1.3 * Math.sin(u * 2) - u * 0.4, z + Math.sin(a) * r + Math.cos(a) * w] }, 7, 2, 0.02, c)
      }
    }
    for (const x of [-6.4, -4.2, 4.2, 6.4]) { k.cyl(0.015, 0.015, 1.5, C.ink, x, 4.2, 0, { seg: 4 }); k.turned([[0.1, 0, C.woodDark], [0.34, 0.24], [0.36, 0.34], [0.2, 0.34]], x, 3.86, 0, { seg: 16 }); k.clump(0.4, '#23774a', '#8cc84f', x, 4.24, 0, { detail: 2, seed: x }); for (let j = 0; j < 5; j++) k.tube([[x + Math.cos(j * 1.26) * 0.3, 4.2, Math.sin(j * 1.26) * 0.3], [x + Math.cos(j * 1.26) * 0.44, 3.7, Math.sin(j * 1.26) * 0.44]], 0.03, C.leaf, { steps: 3, sides: 4 }) }
    // Two big leaves on the lawn: one healthy, one not.
    for (const [x, c, rim, vein] of [[-5.6, '#3fa052', '#6fc763', '#b4e07a'], [5.6, '#9aa83a', '#c7bf4e', '#e4d36a']] as const) {
      k.turned([[1.1, 0, C.woodDark], [1.1, 0.16], [0.9, 0.24], [0.9, 0.24, C.kumkum], [0.86, 0.34], [0.86, 0.34, C.turmeric], [0.4, 0.44], [0.14, 0.6], [0.12, 1]], x, 0, 6.6, { seg: 28 })
      const at = (u: number, w: number): V3 => {
        const b = Math.sin(Math.PI * Math.min(1, u * 0.96 + 0.03)) ** 0.75 * 1.5 * (1 - u * 0.2)
        return [x + w * b, 0.95 + u * 4, 6.6 + Math.abs(w) * 0.32 - Math.sin(u * 2.6) * 0.18 + Math.sin(u * 22) * 0.02 * Math.abs(w)]
      }
      k.sheet((u, v) => at(u, v * 2 - 1), 26, 14, 0.12, c, rim, { top: rim })
      k.tube(Array.from({ length: 8 }, (_, i) => { const p = at(i / 7, 0); return [p[0], p[1], p[2] + 0.14] as V3 }), 0.07, vein, { steps: 24, sides: 6 })
      for (let i = 1; i < 7; i++) for (const s of [-1, 1]) k.tube([0, 0.35, 0.7, 0.92].map((w) => { const p = at(Math.min(0.97, i / 8 + w * 0.12), s * w); return [p[0], p[1], p[2] + 0.13] as V3 }), 0.034, vein, { steps: 10, sides: 5 })
      if (x > 0) for (const [u, w, r] of [[0.2, -0.5, 0.26], [0.35, 0.55, 0.34], [0.55, -0.35, 0.28], [0.62, 0.5, 0.2], [0.78, 0.1, 0.22], [0.42, -0.7, 0.16]]) {
        const p = at(u, w)
        const ry = w < 0 ? -0.24 : 0.24
        k.ball(r, '#7c4a22', p[0], p[1], p[2] + 0.15, { s: [1, 1, 0.2], ry, seg: 18 }); k.ball(r * 0.62, '#3d2413', p[0], p[1], p[2] + 0.2, { s: [1, 1, 0.2], ry, seg: 14 }); k.torus(r * 1.08, 0.035, '#f0d05a', p[0], p[1], p[2] + 0.15, { ry, seg: 20 })
      }
      // The frame the scanner runs on
      for (const s of [-1, 1]) { k.cyl(0.07, 0.07, 5.2, C.steel, x + s * 1.9, 0, 6.7, { metal: true, seg: 10 }); k.box(0.5, 0.12, 0.8, C.indigo, x + s * 1.9, 0, 6.7, { r: 0.03 }) }
      k.box(4, 0.16, 0.2, C.indigo, x, 5.16, 6.7, { r: 0.04 })
    }
    signAt(g, 'Plant leaf disease', 6.6, 1.3, [0, 4.5, R + 1.5], { bg: C.white, fg: C.parrot, border: C.parrot, sub: '77 features, three models', split: 0.62, doubleSided: true })
    for (const x of [-5.6, 5.6]) signAt(g, x < 0 ? 'Healthy' : 'Diseased', 1.9, 0.5, [x, 0.42, 7.75], { bg: x < 0 ? C.parrot : C.kumkum, rx: -0.3 })
    hedge(k, -3, -1.9, 7.6, 0.4); hedge(k, 1.9, 3, 7.6, 0.4)
    doll(k, 1.4, 8.2, C.white, C.parrot, 0, 1, 'woman', 0.3); doll(k, -1.6, 8.4, C.blue, C.white, 0, 1, 'student', -0.2)
    // The scanner sweeps up and down the leaves.
    const bar = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.08, 0.7), new THREE.MeshStandardMaterial({ color: '#9ff5ff', emissive: '#5ff0ff', emissiveIntensity: 1.6, transparent: true, opacity: 0.75 }))
    const bar2 = bar.clone()
    g.add(bar, bar2)
    ticks.push((t, _d, still) => {
      const y = 2.9 + (still ? 0 : Math.sin(t * 1.4)) * 1.8
      bar.position.set(-5.6, y, 6.8); bar2.position.set(5.6, y, 6.8)
    })
  },

  /* A signal tower whose wall is a live pulse tape. */
  uptime(g, k, ticks) {
    k.box(12.4, 0.4, 7.4, C.stone, 0, 0, 0, { r: 0.08 })
    k.box(11, 5, 5.4, C.blue, 0, 0.3, 0, { r: 0.16 }); k.box(11.1, 0.7, 5.5, C.indigo, 0, 0.3, 0, { r: 0.04 })
    k.box(11.4, 0.36, 5.8, C.white, 0, 5.1, 0, { r: 0.06 }); k.box(11.2, 0.12, 5.6, C.turmeric, 0, 4.98, 0, { r: 0 })
    for (const s of [-1, 1]) {
      k.box(0.3, 4.4, 0.3, C.white, s * 5.4, 0.6, 2.6, { r: 0.05 })
      // Server racks behind glass on the sides
      k.box(0.16, 3, 3.6, C.ink, s * 5.5, 1.2, 0, { r: 0.05 })
      for (let i = 0; i < 4; i++) { k.box(0.2, 2.7, 0.74, '#2c3556', s * 5.52, 1.35, -1.3 + i * 0.87, { r: 0.02 }); for (let j = 0; j < 8; j++) { k.box(0.24, 0.05, 0.6, '#50608f', s * 5.52, 1.5 + j * 0.31, -1.3 + i * 0.87, { r: 0 }); k.box(0.26, 0.06, 0.06, (i + j) % 4 ? '#4be38a' : '#ffb74a', s * 5.52, 1.6 + j * 0.31, -1.5 + i * 0.87, { r: 0, glow: true }) } }
    }
    // Screen with bezel, stand and a row of status lamps
    k.box(10.3, 2.9, 0.26, C.ink, 0, 0.98, 2.66, { r: 0.08 }); k.box(9.8, 2.44, 0.3, '#0b1230', 0, 1.2, 2.68, { r: 0.04 })
    k.torus(0.12, 0.03, C.sky, -4.6, 3.98, 2.82, { seg: 14 })
    for (let i = 0; i < 16; i++) k.ball(0.09, i === 11 ? '#ff6a5c' : '#4be38a', -3.75 + i * 0.5, 4.3, 2.74, { glow: true, seg: 10 })
    k.box(9.4, 0.5, 0.2, C.indigo, 0, 4.06, 2.62, { r: 0.04 })
    // Roof: railing, units, cable ladder
    railing(k, -5.5, 5.5, 5.44, 2.7, C.white, 0.6); for (const s of [-1, 1]) k.box(0.07, 0.07, 5.4, C.white, s * 5.55, 6.04, 0, { r: 0 })
    for (const x of [-4.2, -2.6]) { k.box(1.3, 0.9, 1.1, C.stone, x, 5.46, -1.6, { r: 0.05 }); k.torus(0.34, 0.05, C.grey, x, 6.38, -1.6, { rx: Math.PI / 2, seg: 18 }); for (let i = 0; i < 4; i++) k.box(0.6, 0.03, 0.08, C.grey, x, 6.36, -1.6, { ry: i * 0.785, r: 0 }) }
    // Mast: turned red and white rings with two galleries
    k.turned([[1.9, 0, C.stone], [1.9, 0.3], [1.5, 0.5]], 2.6, 5.4, -0.6, { seg: 30 })
    for (let i = 0; i < 7; i++) {
      const r0 = 1.25 - i * 0.14, r1 = r0 - 0.14
      k.turned([[r0, 0, i % 2 ? C.white : C.kumkum], [(r0 + r1) / 2 - 0.02, 0.7], [r1, 1.3], [r1 + 0.14, 1.36], [r1 + 0.14, 1.46], [r1, 1.5]], 2.6, 5.5 + i * 1.5, -0.6, { seg: 34, smooth: 2 })
    }
    for (const [y, r] of [[9.9, 1.35], [12.9, 1.0]]) {
      k.turned([[r - 0.5, 0, C.indigo], [r, 0.1], [r, 0.18], [0, 0.18]], 2.6, y, -0.6, { seg: 28 })
      for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; k.cyl(0.02, 0.02, 0.5, C.white, 2.6 + Math.cos(a) * (r - 0.06), y + 0.16, -0.6 + Math.sin(a) * (r - 0.06), { seg: 4 }) }
      k.torus(r - 0.06, 0.03, C.white, 2.6, y + 0.66, -0.6, { rx: Math.PI / 2, seg: 28 })
    }
    for (let i = 0; i < 22; i++) k.box(0.44, 0.04, 0.04, C.indigo, 2.6, 6 + i * 0.44, -0.6 + 1.25 - i * 0.04, { r: 0 })
    for (const s of [-1, 1]) k.tube([[2.6 + s * 0.22, 5.8, 0.68], [2.6 + s * 0.22, 15.4, -0.2]], 0.03, C.indigo, { steps: 3, sides: 5 })
    k.cyl(0.06, 0.1, 2.4, C.white, 2.6, 15.9, -0.6); for (let i = 0; i < 3; i++) k.cyl(0.03, 0.03, 1.1 - i * 0.24, C.white, 2.6, 16.6 + i * 0.46 - (1.1 - i * 0.24) / 2, -0.6, { rz: Math.PI / 2, seg: 6 })
    for (const [x, z] of [[-3.5, -2], [5, -2.2], [5, 2.2]]) k.tube([[2.6, 14.6, -0.6], [x, 5.5, z]], 0.018, C.ink, { steps: 2, sides: 4 })
    for (const [y, a, s] of [[9.2, 0.5, 1], [11.6, -0.6, 0.8], [13.9, 0.1, 0.62]]) {
      const dx = Math.sin(a), dz = Math.cos(a)
      k.sheet((u, v) => { const t = v * 6.283, r = u * 1.05 * s, d = 1.75 + u * u * 0.42 * s; const px = Math.cos(t) * r, py = Math.sin(t) * r; return [2.6 + dx * d + dz * px, y + py, -0.6 + dz * d - dx * px] }, 8, 24, 0.05, C.white, '#e2e7f2')
      k.tube([[2.6 + dx * 1.75, y, -0.6 + dz * 1.75], [2.6 + dx * 2.6, y, -0.6 + dz * 2.6]], 0.03, C.indigo, { steps: 2, sides: 5 }); k.ball(0.15 * s, C.kumkum, 2.6 + dx * 2.6, y, -0.6 + dz * 2.6, { seg: 12 })
      k.tube([[2.6, y - 0.1, -0.6], [2.6 + dx * 1.8, y, -0.6 + dz * 1.8]], 0.07, C.indigo, { steps: 2, sides: 6 })
    }
    signAt(g, 'Uptime and logs', 6.4, 1.4, [-2, 7.1, 2.0], { bg: C.indigo, border: C.sky, sub: 'Every 30 seconds, all day', split: 0.62, doubleSided: true })
    k.box(6.6, 1.6, 0.1, C.sky, -2, 6.3, 1.94, { r: 0.04 }); for (const x of [-4.4, 0.4]) k.cyl(0.08, 0.08, 1.6, C.indigo, x, 5.2, 1.9)
    doll(k, 4.6, 4.2, C.orange, C.white, 0, 1, 'man', -0.5); doll(k, -5.2, 4.4, C.teal, C.white, 0, 1, 'girl', 0.5)
    pot(k, -5.7, 0.4, 3.2, 1.1, 1); pot(k, 5.7, 0.4, 3.2, 1.1, 2)
    const N = 32
    const tape = inst(g, new THREE.BoxGeometry(0.2, 1, 0.14), new THREE.MeshStandardMaterial({ emissiveIntensity: 1, emissive: '#fff', roughness: 0.5 }), N * 2)
    ;(tape.material as THREE.MeshStandardMaterial).onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * 0.85;')
    }
    const red = new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff3b30', emissiveIntensity: 1 })
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), red)
    lamp.position.set(2.6, 18.4, -0.6); g.add(lamp)
    ticks.push((t, _d, still) => {
      const step = still ? 0 : Math.floor(t * 2.2)
      for (let row = 0; row < 2; row++) for (let i = 0; i < N; i++) {
        const id = i + step + row * 40
        const down = row === 0 && id % 46 < 3
        const h = down ? 0.28 : 0.5 + 0.4 * Math.abs(Math.sin(id * 1.7) * Math.cos(id * 0.6))
        tape.setMatrixAt(row * N + i, M.compose(V.set(-4.5 + (i * 9) / (N - 1), 1.4 + row * 1.16 + h / 2, 2.9), Q.identity(), S.set(1, h, 1)))
        tape.setColorAt(row * N + i, COL.set(down ? '#ff4a3d' : row ? '#4bd6ff' : '#4be38a'))
      }
      S.set(1, 1, 1)
      tape.instanceMatrix.needsUpdate = true
      if (tape.instanceColor) tape.instanceColor.needsUpdate = true
      red.emissiveIntensity = still ? 1 : 0.25 + (Math.sin(t * 3) > 0.2 ? 2.2 : 0)
    })
  },

  /* An office whose facade is a task board. */
  teamflow(g, k, ticks) {
    k.box(15.4, 0.4, 9.4, C.stone, 0, 0, 0.6, { r: 0.08 }); for (let i = 0; i < 7; i++) k.box(0.03, 0.03, 3.4, '#aab0c6', -6 + i * 2, 0.39, 3.6, { r: 0 })
    k.box(14, 8.4, 6.6, C.violet, 0, 0.3, -0.6, { r: 0.18 }); k.box(14.1, 0.9, 6.7, '#5f3590', 0, 0.3, -0.6, { r: 0.04 })
    k.box(14.5, 0.4, 7.1, C.white, 0, 8.5, -0.6, { r: 0.08 }); k.box(14.3, 0.14, 6.9, C.turmeric, 0, 8.38, -0.6, { r: 0 })
    // Glass bands with mullions down both sides
    for (const s of [-1, 1]) for (let f = 0; f < 3; f++) {
      k.box(0.16, 1.7, 5.6, '#34245c', s * 7, 1.2 + f * 2.4, -0.6, { r: 0.04 })
      for (let i = 0; i < 4; i++) k.box(0.2, 1.46, 1.2, i % 3 ? '#ffe2a0' : '#c9e6f4', s * 7, 1.32 + f * 2.4, -2.62 + i * 1.35, { r: 0.02, glow: true })
      k.box(0.5, 0.12, 5.9, C.white, s * 7.1, 2.98 + f * 2.4, -0.6, { r: 0.03 })
    }
    // Board
    k.box(13.2, 6.7, 0.24, '#5f3590', 0, 1.55, 2.7, { r: 0.1 }); k.box(12.8, 6.4, 0.3, '#f3f0fa', 0, 1.7, 2.75, { r: 0.08 })
    for (const x of [-2.1, 2.1]) k.box(0.08, 5.6, 0.1, '#c9bfe0', x, 1.9, 2.92, { r: 0 })
    for (const [i, c] of [C.turmeric, C.sky, C.parrot].entries()) k.box(3.5, 0.12, 0.1, c, (i - 1) * 4.2, 7.06, 2.93, { r: 0.02 })
    // Door under a canopy
    k.box(3, 2.1, 0.4, C.indigo, 0, 0.3, 2.86, { r: 0.06 }); for (const s of [-1, 1]) { k.box(1.2, 1.7, 0.5, '#ffe8b8', s * 0.66, 0.42, 2.86, { r: 0.02, glow: true }); k.box(0.05, 0.6, 0.56, C.steel, s * 0.16, 0.9, 2.88, { r: 0, metal: true }) }
    k.box(4.2, 0.16, 1.8, C.white, 0, 2.36, 3.6, { r: 0.05 }); k.box(4.3, 0.1, 0.1, C.turmeric, 0, 2.34, 4.48, { r: 0 }); for (const s of [-1, 1]) k.cyl(0.06, 0.06, 2, C.steel, s * 1.9, 0.4, 4.3, { metal: true, seg: 10 })
    ;['To do', 'Doing', 'Done'].forEach((t, i) => signAt(g, t, 3.4, 0.7, [(i - 1) * 4.2, 7.6, 2.93], { bg: null, fg: C.indigo, weight: 800 }))
    k.box(7, 0.2, 0.2, C.indigo, 0, 8.9, 1.6); for (const x of [-3, 3]) k.cyl(0.08, 0.08, 1, C.indigo, x, 8.6, 1.6)
    signAt(g, 'TeamFlow', 6.6, 1.5, [0, 9.8, 1.72], { bg: C.indigo, border: C.turmeric, doubleSided: true }); k.box(6.8, 1.7, 0.1, C.turmeric, 0, 8.95, 1.64, { r: 0.04 })
    // Roof garden, solar panels, tank
    tank(k, 5.4, 8.9, -2.4, 0.95)
    for (let i = 0; i < 3; i++) { k.box(1.7, 0.08, 1.2, C.ink, -5.4 + i * 1.9, 9.3, -2.2, { rx: 0.4, r: 0.02 }); for (let j = 0; j < 3; j++) k.box(1.6, 0.1, 0.03, C.blue, -5.4 + i * 1.9, 9.3, -2.56 + j * 0.36, { rx: 0.4, r: 0 }) }
    for (const x of [-6, -4.8, 4.8, 6]) k.clump(0.5, '#1f6b40', C.lime, x, 9.2, 1.8, { detail: 2, seed: x })
    railing(k, -7, -3.6, 8.9, 2.4, C.white, 0.55); railing(k, 3.6, 7, 8.9, 2.4, C.white, 0.55)
    for (const s of [-1, 1]) { k.box(2.6, 0.5, 0.8, C.woodDark, s * 5.4, 0.4, 4.4, { r: 0.05 }); for (let i = 0; i < 4; i++) k.clump(0.36, '#1f6b40', i % 2 ? C.lime : '#f0a7c4', s * 5.4 - 0.95 + i * 0.62, 1.0, 4.4, { detail: 2, seed: i }) }
    doll(k, -3.2, 4.4, C.teal, C.white, 0.4, 1, 'student', 0.7); doll(k, -2.2, 4.7, C.kumkum, C.turmeric, 0.4, 1, 'woman', -0.7); doll(k, 3.2, 4.5, C.parrot, C.white, 0.4, 1, 'man', -0.4)
    const colors = [C.turmeric, C.pink, C.sky, C.lime, C.orange, C.teal, C.rose]
    const cards = colors.map((c, i) => {
      const ck = new Kit()
      ck.box(3.2, 0.82, 0.24, c, 0, -0.41, 0, { r: 0.1 }); ck.box(0.14, 0.62, 0.27, C.indigo, -1.42, -0.31, 0, { r: 0.04 })
      ck.box(1.8, 0.1, 0.06, C.indigo, -0.28, 0.06, 0.13, { r: 0 }); ck.box(1.1, 0.08, 0.06, C.indigo, -0.63, -0.18, 0.13, { r: 0 })
      // Whose card it is
      ck.ball(0.22, C.skin, 1.16, -0.02, 0.14, { seg: 12, s: [1, 1, 0.5] }); ck.ball(0.225, '#17131f', 1.16, 0.05, 0.12, { seg: 12, s: [1, 0.8, 0.5] }); for (const s of [-1, 1]) ck.ball(0.03, C.ink, 1.16 + s * 0.08, -0.04, 0.25, { seg: 6 })
      ck.ball(0.07, C.kumkum, 0, 0.36, 0.14, { seg: 8 })
      const m = ck.build(false)
      g.add(m)
      return { m, col: i % 3, x: 0, y: 0, z: 0, set: false }
    })
    let last = 0
    ticks.push((t, dt, still) => {
      if (!still && t - last > 2.4) {
        last = t
        // Move the oldest open card along; when all are done, start a new sprint.
        const open = cards.filter((c) => c.col < 2)
        if (open.length) { const c = open.sort((a, b) => b.col - a.col || a.y - b.y)[0]; c.col++; cards.push(cards.splice(cards.indexOf(c), 1)[0]) }
        else cards.forEach((c, i) => { c.col = i % 3 === 2 ? 1 : 0 })
      }
      const n = [0, 0, 0]
      for (const c of cards) {
        const tx = (c.col - 1) * 4.2, ty = 6.4 - n[c.col]++ * 0.94
        if (!c.set) { c.x = tx; c.y = ty; c.set = true }
        const k2 = 1 - Math.exp(-5 * dt)
        c.x = lerp(c.x, tx, k2); c.y = lerp(c.y, ty, k2)
        const moving = Math.abs(c.x - tx) + Math.abs(c.y - ty)
        c.m.position.set(c.x, c.y, 3.02 + Math.min(0.5, moving * 0.25))
        c.m.rotation.z = (tx - c.x) * -0.03
      }
    })
  },

  /* A gullak, the clay pot you save coins in. */
  spendx(g, k, ticks) {
    const CLAY = '#c9622f', CLAY2 = '#e07a3e'
    k.turned([[4.4, 0, C.stone], [4.4, 0.24], [4.1, 0.3], [4.1, 0.3, '#e2dccf'], [4.1, 0.5], [3.7, 0.6], [3.7, 0.6, C.indigo], [3.6, 0.95], [3.6, 0.95, C.turmeric], [3.5, 1.04], [2.2, 1.12]], 0, 0, 0, { seg: 56 })
    for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; k.ball(0.12, i % 2 ? C.turmeric : C.white, Math.sin(a) * 3.64, 0.78, Math.cos(a) * 3.64, { seg: 8, s: [1, 1, 0.6], ry: a }) }
    // The pot, painted in bands
    k.turned([[1.6, 0, CLAY], [2.1, 0.16], [2.75, 0.7], [3.1, 1.4], [3.14, 1.5], [3.14, 1.5, C.turmeric], [3.17, 1.64], [3.14, 1.78], [3.14, 1.78, CLAY], [3.13, 2.0], [3.1, 2.2], [3.1, 2.2, C.white], [3.06, 2.36], [2.98, 2.52], [2.98, 2.52, CLAY2], [2.7, 3.05], [2.2, 3.6], [1.5, 4.08], [0.9, 4.32], [0.64, 4.4], [0.64, 4.4, C.turmeric], [0.74, 4.56], [0.72, 4.72], [0.5, 4.95], [0.2, 5.1], [0, 5.14]], 0, 1, 0, { seg: 64, smooth: 4 })
    const onPot = (a: number, r: number, fn: (x: number, z: number) => void) => fn(Math.sin(a) * r, Math.cos(a) * r)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * 6.283
      // Painted flowers on the belly, leaves on the shoulder
      onPot(a, 3.13, (x, z) => { for (let j = 0; j < 6; j++) { const b = (j / 6) * 6.283; k.ball(0.1, i % 2 ? C.white : C.rose, x + Math.cos(a) * Math.cos(b) * 0.16, 3.0 + Math.sin(b) * 0.16, z - Math.sin(a) * Math.cos(b) * 0.16, { seg: 7, s: [1, 1, 0.5], ry: a }) } k.ball(0.09, C.turmeric, x * 1.01, 3.0, z * 1.01, { seg: 8 }) })
      onPot(a + 0.2, 2.5, (x, z) => k.ball(0.24, i % 2 ? C.parrot : C.turmeric, x, 4.42, z, { seg: 10, s: [0.5, 1.2, 0.24], ry: a + 0.2, rx: -0.85 }))
      onPot(a, 2.72, (x, z) => k.ball(0.14, i % 2 ? C.white : C.kumkum, x, 1.75, z, { seg: 9, s: [1, 1, 0.5], ry: a }))
    }
    k.box(1.8, 0.14, 0.56, C.turmeric, 0, 4.66, 2.03, { rx: -0.62, r: 0.06 }); k.box(1.6, 0.18, 0.34, C.ink, 0, 4.66, 2.05, { rx: -0.62, r: 0.06 })
    k.beads(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 6.283; return [Math.sin(a) * 0.82, 5.36 - (i % 2) * 0.16, Math.cos(a) * 0.82] as V3 }), 0.12, FLOWERS, 32)
    // Coin stacks
    for (const [x, z, n] of [[-4.6, 2.6, 5], [4.6, 2.4, 8], [5.4, 0.4, 4], [-5.2, 0.6, 3], [-3.4, 3.6, 2]]) for (let i = 0; i < n; i++) {
      const cx = x + Math.sin(i * 2.2 + x) * 0.07, cz = z + Math.cos(i * 1.7) * 0.07
      k.turned([[0.74, 0, '#e9b53a'], [0.8, 0.03], [0.8, 0.19], [0.74, 0.22], [0.66, 0.2], [0, 0.2]], cx, i * 0.23, cz, { seg: 30, metal: true })
    }
    for (const [x, z, r] of [[-2.6, 5.2, 0.3], [2.2, 5.4, 1.2], [1.2, 4.9, 2.2]]) k.turned([[0.74, 0, '#e9b53a'], [0.8, 0.03], [0.8, 0.12], [0.74, 0.15], [0.66, 0.13], [0, 0.13]], x, 0.04, z, { seg: 28, metal: true, rx: 0.08 * r })
    doll(k, -3.7, 4.9, C.sky, C.kumkum, 0, 1, 'woman', 0.5); doll(k, 3.4, 5.0, C.parrot, C.turmeric, 0, 0.8, 'girl', -0.4)
    k.box(5.3, 1.6, 0.14, C.turmeric, 0, 0.3, 4.5, { r: 0.05 })
    for (const x of [-2, 2]) k.turned([[0.2, 0, C.indigo], [0.2, 0.1], [0.1, 0.2], [0.1, 0.5]], x, 0, 4.4, { seg: 14 })
    signAt(g, 'SpendX', 5, 1.3, [0, 1.1, 4.6], { bg: C.kumkum, border: C.turmeric, doubleSided: true })
    // Oil lamps round the base
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (0.8 + i * 0.32), x = Math.sin(a) * 4.05, z = Math.cos(a) * 4.05; k.turned([[0.12, 0, CLAY], [0.22, 0.06], [0.24, 0.12], [0.1, 0.1]], x, 0.5, z, { seg: 14 }); k.ball(0.06, '#ffd27a', x, 0.72, z, { glow: true, s: [0.8, 1.6, 0.8], seg: 8 }) }
    // Coins drop in, one at a time.
    const coin = new THREE.Group()
    const ck = new Kit(); ck.turned([[0.66, 0, '#f7cf63'], [0.76, 0.02], [0.78, 0.08], [0.76, 0.14], [0.66, 0.16], [0.6, 0.13], [0, 0.13]], 0, 0, -0.08, { rx: Math.PI / 2, seg: 34, metal: true }); ck.turned([[0.6, 0, '#f7cf63'], [0, 0]], 0, 0, -0.05, { rx: Math.PI / 2, seg: 30, metal: true }); ck.cyl(0.62, 0.62, 0.08, '#f0bd45', 0, -0.04, 0, { rx: Math.PI / 2, seg: 30 }); ck.torus(0.7, 0.06, '#e0a52c', 0, 0, 0, { seg: 34, metal: true })
    coin.add(ck.build())
    signAt(coin, '₹', 1, 1, [0, 0, 0.1], { bg: null, fg: '#8a5a12' }); signAt(coin, '₹', 1, 1, [0, 0, -0.1], { bg: null, fg: '#8a5a12', ry: Math.PI })
    g.add(coin)
    ticks.push((t, _d, still) => {
      const u = still ? 0.2 : (t * 0.45) % 1
      const fall = u < 0.5 ? 0 : ((u - 0.5) / 0.35) ** 2
      coin.position.set(0, 7.4 + Math.sin(u * 6) * 0.1 - Math.min(1, fall) * 2.7, 2.05)
      coin.rotation.y = u < 0.5 ? u * Math.PI * 8 : 0
      coin.scale.setScalar(u > 0.84 ? 0.001 : Math.min(1, u * 6 + 0.001))
    })
  },

  /* The garage: one board per kind of skill. */
  garage(g, k) {
    k.box(13, 0.3, 10, C.stone, 0, 0, 0.6, { r: 0.08 }); k.box(11.4, 0.05, 7, '#8d93a8', 0, 0.29, -1, { r: 0 })
    for (const x of [-4.4, -0.4]) k.box(0.1, 0.02, 5.4, C.turmeric, x, 0.34, -0.4, { r: 0 })
    k.ball(0.7, '#2b2f3f', 3.2, 0.31, 1.2, { s: [1, 0.04, 0.7], seg: 18 })
    k.box(11, 4.4, 0.5, C.parrot, 0, 0.2, -4.4, { r: 0.06 }); k.box(10.4, 3.2, 0.1, '#1c7a50', 0, 1.3, -4.12, { r: 0, glow: true }); k.box(11, 1.1, 0.56, '#176b46', 0, 0.2, -4.38, { r: 0 })
    for (const s of [-1, 1]) {
      k.box(0.5, 4.4, 5, C.parrot, s * 5.3, 0.2, -2.1, { r: 0.06 }); k.box(0.56, 1.1, 5.04, '#176b46', s * 5.3, 0.2, -2.1, { r: 0 })
      k.turned([[0.36, 0, C.white], [0.36, 0.24], [0.22, 0.4], [0.22, 0.4, C.kumkum], [0.22, 0.6], [0.22, 0.6, C.white], [0.19, 4], [0.3, 4.2], [0.36, 4.5]], s * 5.2, 0.2, 1, { seg: 22 })
      k.at(s * 5.56, 0, -2.2, (s * Math.PI) / 2, () => window_(k, 0, 1.9, 0, 1.6, 1.3, C.white, { shade: C.kumkum }))
    }
    // Corrugated roof
    k.sheet((u, v) => [-6.1 + v * 12.2, 5.0 + (1 - u) * 0.5 + Math.cos(v * Math.PI * 2 * 22) * 0.075, -5 + u * 6.8], 3, 176, 0.07, C.kumkum, '#a82b23')
    for (const z of [-4.6, -1.6, 1.4]) k.box(12, 0.2, 0.2, C.indigo, 0, 5.12 - (z + 5) * 0.073, z, { r: 0 })
    k.box(12.3, 0.3, 0.14, C.turmeric, 0, 4.82, 1.78, { r: 0.04 })
    // Tools on the back wall, one board per kind of skill
    const names = ['Interfaces', 'Servers', 'Data', 'Learning', 'Tools']
    for (let i = 0; i < 5; i++) {
      const x = -4 + i * 2
      k.box(1.7, 2.2, 0.1, '#a5743f', x, 1.6, -4.06, { r: 0.03, glow: true }); k.box(1.8, 0.46, 0.12, i % 2 ? C.indigo : C.kumkum, x, 3.84, -4.1, { r: 0.04 })
      signAt(g, names[i], 1.6, 0.36, [x, 4.07, -4.02], { bg: null, fg: C.white, px: 150 })
      const col = i % 2 ? C.kumkum : C.turmeric
      // Spanner
      k.tube([[x - 0.5, 1.95, -3.98], [x - 0.5, 3.1, -3.98]], 0.06, C.steel, { metal: true, steps: 2, sides: 6 }); k.torus(0.16, 0.06, C.steel, x - 0.5, 3.24, -3.98, { metal: true, seg: 14, arc: 5, rz: 1.9 }); k.torus(0.13, 0.05, C.steel, x - 0.5, 1.82, -3.98, { metal: true, seg: 14 })
      // Screwdriver and hammer
      k.turned([[0.08, 0, col], [0.11, 0.1], [0.09, 0.4], [0.05, 0.5], [0.05, 0.5, C.steel], [0.025, 0.54], [0.025, 1.1]], x - 0.05, 1.8, -3.98, { seg: 10 })
      k.cyl(0.045, 0.06, 1.1, C.woodDark, x + 0.45, 1.8, -3.98, { seg: 8 }); k.box(0.5, 0.22, 0.2, C.steel, x + 0.45, 2.86, -3.98, { r: 0.04, metal: true })
      for (let j = 0; j < 4; j++) k.ball(0.03, C.ink, x - 0.7 + j * 0.46, 3.62, -4.02, { seg: 6 })
    }
    // Bench with a vice, drawers and parts
    k.box(4.4, 0.16, 1.4, C.woodDark, 2.8, 1.3, -3.2, { r: 0.04 }); for (const s of [-1, 1]) { k.box(1.2, 1, 1.1, C.blue, 2.8 + s * 1.4, 0.32, -3.2, { r: 0.05 }); for (let j = 0; j < 3; j++) { k.box(1.0, 0.24, 0.06, '#3f86d8', 2.8 + s * 1.4, 0.42 + j * 0.3, -2.64, { r: 0 }); k.box(0.4, 0.05, 0.1, C.steel, 2.8 + s * 1.4, 0.54 + j * 0.3, -2.6, { r: 0, metal: true }) } }
    k.box(1.1, 0.5, 0.7, C.kumkum, 3.6, 1.46, -3.2, { r: 0.06 }); k.tube([[3.2, 1.96, -3.2], [3.3, 2.2, -3.2], [3.9, 2.2, -3.2], [4, 1.96, -3.2]], 0.05, C.ink, { steps: 10 })
    k.box(0.5, 0.34, 0.4, C.indigo, 1.6, 1.46, -3, { r: 0.04 }); k.cyl(0.04, 0.04, 0.5, C.steel, 1.6, 1.36, -2.7, { rx: Math.PI / 2, metal: true })
    for (let i = 0; i < 5; i++) k.turned([[0.1, 0, [C.turmeric, C.parrot, C.kumkum][i % 3]], [0.1, 0.26], [0.04, 0.34], [0.05, 0.4], [0, 0.42]], 2.2 + i * 0.22, 1.46, -3.5, { seg: 10 })
    // Tyres
    const tyre = (x: number, y: number, z: number) => { k.turned([[0.4, -0.16, '#232839'], [0.6, -0.2], [0.74, -0.1], [0.74, 0.1], [0.6, 0.2], [0.4, 0.16]], x, y, z, { seg: 28, smooth: 2 }); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; k.box(0.06, 0.26, 0.06, '#1a1e2c', x + Math.cos(a) * 0.74, y - 0.13, z + Math.sin(a) * 0.74, { ry: -a, r: 0 }) } }
    for (let i = 0; i < 4; i++) tyre(-6.6 + Math.sin(i * 3) * 0.06, 0.24 + i * 0.42, 2); for (let i = 0; i < 2; i++) tyre(-6.4, 0.24 + i * 0.42, 3.8)
    // Drum, oil cans, an old petrol pump
    k.turned([[0.6, 0, C.blue], [0.64, 0.06], [0.6, 0.14], [0.6, 0.5], [0.66, 0.54], [0.6, 0.58], [0.6, 1.0], [0.66, 1.04], [0.6, 1.08], [0.6, 1.4], [0.64, 1.46], [0.56, 1.46], [0.54, 1.42], [0, 1.42]], 6.3, 0.2, 1.2, { seg: 28 })
    k.turned([[0.7, 0, C.stone], [0.7, 0.14], [0.5, 0.2], [0.5, 0.2, C.kumkum], [0.46, 1.6], [0.52, 1.7], [0.52, 1.7, C.white], [0.52, 2.3], [0.46, 2.4], [0.46, 2.4, C.kumkum], [0.3, 2.55]], 5.6, 0.3, 4.2, { seg: 26 }); k.ball(0.4, '#fff3cf', 5.6, 3.16, 4.2, { glow: true, seg: 20 }); k.cyl(0.3, 0.3, 0.06, C.ink, 5.6, 2.28, 4.7, { rx: Math.PI / 2, seg: 20 }); k.tube([[6.1, 1.7, 4.2], [6.6, 1.4, 4.4], [6.4, 0.6, 4.5], [6.1, 0.9, 4.5]], 0.05, C.ink, { steps: 16 })
    // An auto up on the lift, hood off, engine out
    k.box(0.5, 1.5, 0.5, C.turmeric, -2.4, 0.3, -1, { r: 0.05 }); k.cyl(0.2, 0.2, 1.4, C.steel, -2.4, 0.9, -1, { metal: true }); k.box(1.8, 0.16, 2.6, C.grey, -2.4, 2.0, -1, { r: 0.04 })
    k.at(-2.4, 1.9, -1, -Math.PI / 2, () => {
      k.loft([oval(-1.5, 0.7, 0.45, 0.95, 5, 24), oval(-1.35, 0.78, 0.36, 1, 6, 24), oval(-0.6, 0.78, 0.36, 1, 6, 24), oval(-0.35, 0.76, 0.36, 0.6, 5, 24), oval(0.5, 0.74, 0.36, 0.55, 5, 24)], C.parrot)
      k.loft([oval(0.5, 0.74, 0.36, 1.16, 6, 24), oval(0.9, 0.74, 0.44, 1.18, 4, 24), oval(1.25, 0.62, 0.56, 1.06, 3, 24), oval(1.48, 0.36, 0.66, 0.92, 2.4, 24), oval(1.53, 0.1, 0.74, 0.84, 2, 24)], C.parrot)
      k.ball(0.16, '#fffbe6', 1.5, 0.8, 0, { s: [0.5, 1, 1], seg: 14 })
      k.tube([[0.95, 1.16, -0.66], [0.9, 1.74, -0.64], [0.9, 1.74, 0.64], [0.95, 1.16, 0.66]], 0.03, C.ink, { steps: 20 })
      for (const x of [-1.4, -0.5, 0.4]) k.tube([[x, 1, -0.74], [x, 1.9, -0.72], [x, 2.02, 0], [x, 1.9, 0.72], [x, 1, 0.74]], 0.03, C.steel, { steps: 20, metal: true })
      k.box(0.5, 0.2, 1.2, C.kumkum, -0.95, 0.98, 0, { r: 0.08 })
      for (const z of [-0.7, 0.7]) k.cyl(0.14, 0.14, 0.16, C.steel, -0.92, 0.34 - 0.08, z, { rx: Math.PI / 2, metal: true, seg: 14 })
    })
    k.box(0.8, 0.7, 0.7, C.grey, 0.6, 0.6, -0.4, { r: 0.08 }); for (let i = 0; i < 5; i++) k.box(0.84, 0.05, 0.74, C.steel, 0.6, 0.72 + i * 0.11, -0.4, { r: 0, metal: true }); k.cyl(0.16, 0.2, 0.5, C.grey, 0.6, 1.28, -0.4, { seg: 14 }); for (const s of [-1, 1]) k.box(0.1, 0.3, 0.8, C.turmeric, 0.6 + s * 0.34, 0.3, -0.4, { r: 0 })
    k.tube([[0.6, 4.7, -0.6], [0.6, 2.2, -0.5]], 0.03, C.steel, { metal: true, steps: 4, sides: 6 }); k.torus(0.16, 0.04, C.turmeric, 0.6, 2.06, -0.5, { seg: 16, arc: 5 })
    doll(k, -0.6, 1.2, C.blue, C.turmeric, 0.3, 1, 'man', 0.4); doll(k, 1.7, -1.4, C.orange, C.white, 0.3, 1, 'student', -0.6)
    for (const x of [-2.8, 2.8]) { k.cyl(0.02, 0.02, 0.7, C.ink, x, 4.2, -0.6, { seg: 4 }); k.turned([[0.5, 0, C.parrot], [0.4, 0.16], [0.1, 0.3], [0.06, 0.4]], x, 3.9, -0.6, { seg: 20 }); k.ball(0.2, '#fff1bd', x, 3.9, -0.6, { glow: true, seg: 12 }) }
    signAt(g, 'Skills garage', 7.4, 1.5, [0, 6.15, 1.4], { bg: C.turmeric, fg: C.indigo, border: C.indigo, sub: 'Tools, and where I used them', split: 0.62, doubleSided: true }); k.box(7.6, 1.7, 0.1, C.indigo, 0, 5.3, 1.34, { r: 0.04 })
    for (let i = 0; i < 24; i++) k.ball(0.07, '#ffe9a8', -3.68 + i * 0.32, 7.04, 1.4, { glow: true, seg: 8 })
    for (const x of [-3, 3]) k.cyl(0.08, 0.08, 1, C.indigo, x, 4.8, 1.3)
  },

  /* A red post box taller than the post office. */
  post(g, k, ticks) {
    k.box(14, 0.4, 8, C.stone, 0.4, 0, 0.4, { r: 0.08 })
    for (let i = 0; i < 7; i++) k.box(0.03, 0.03, 4, '#aab0c6', -5.6 + i * 2, 0.39, 2.4, { r: 0 })
    k.at(-3.4, 0, -0.6, 0, () => {
      k.box(7.2, 3.8, 5, C.kumkum, 0, 0.3, 0, { r: 0.1 }); k.box(7.3, 0.8, 5.1, '#a82b23', 0, 0.3, 0, { r: 0.04 })
      for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.4, 3.8, 0.4, C.white, a * 3.45, 0.3, b * 2.36, { r: 0.04 })
      k.box(7.5, 0.22, 5.3, C.white, 0, 4.0, 0, { r: 0.04 }); dentils(k, -3.5, 3.5, 3.84, 2.56, C.white, 0.4)
      const gable = tiledRoof(k, 7.2, 5, 4.2, 1.7, 0.5)
      for (const s of [-1, 1]) k.extrude(gable, 0.2, C.kumkum, s * 3.5, 4.18, 0, { ry: Math.PI / 2, bevel: 0 })
      for (const s of [-1, 1]) k.at(s * 3.6, 0, 0, (s * Math.PI) / 2, () => { window_(k, -1, 1.5, 0, 1, 1.5, C.white, {}); window_(k, 1, 1.5, 0, 1, 1.5, C.white, {}) })
      // Door, counter window with a brass grille, and a porch on turned posts
      arched(k, -1.5, 0.4, 2.55, 1.2, 2.6, C.white, '#7a4526'); k.ball(0.06, C.brass, -1.1, 1.5, 2.72, { metal: true, seg: 8 })
      k.box(2.7, 1.6, 0.2, C.white, 1.3, 1.2, 2.55, { r: 0.05 }); k.box(2.3, 1.25, 0.26, LIT, 1.3, 1.36, 2.55, { r: 0, glow: true }); for (let i = 0; i < 9; i++) k.cyl(0.025, 0.025, 1.25, C.brass, 0.22 + i * 0.27, 1.36, 2.72, { metal: true, seg: 6 }); k.box(2.9, 0.12, 0.6, C.woodDark, 1.3, 1.14, 2.8, { r: 0.03 })
      for (const x of [-3.2, 0, 3.2]) k.turned([[0.26, 0, C.white], [0.26, 0.16], [0.14, 0.3], [0.2, 0.7], [0.12, 1.1], [0.12, 2.2], [0.2, 2.4], [0.24, 2.6]], x, 0.4, 3.7, { seg: 16, smooth: 2 })
      k.box(7.4, 0.14, 1.7, '#a8442a', 0, 3.16, 3.3, { rx: 0.2, r: 0.03 }); for (let i = 0; i < 19; i++) k.geo(new THREE.CylinderGeometry(0.17, 0.2, 1.7, 6, 1, true, -Math.PI / 2, Math.PI), i % 4 ? '#c4552f' : '#d4693c', -3.6 + i * 0.4, 3.24, 3.3, { rx: Math.PI / 2 + 0.2 })
    })
    signAt(g, 'Post office', 5.6, 1.4, [-3.4, 5.2, 2.6], { bg: C.kumkum, border: C.white, sub: 'ಅಂಚೆ ಕಚೇರಿ', subFont: KN, split: 0.56, doubleSided: true }); k.box(5.8, 1.6, 0.1, C.white, -3.4, 4.4, 2.53, { r: 0.04 })
    for (const x of [-5.6, -1.2]) k.cyl(0.08, 0.08, 1.2, C.indigo, x, 3.6, 2.5)
    // Pillar box, with a fluted crown and a scalloped cap
    k.turned([[1.9, 0, C.ink], [1.9, 0.3], [1.8, 0.4], [1.8, 0.62], [1.64, 0.8], [1.64, 0.8, C.kumkum], [1.58, 1.0], [1.55, 2.4], [1.55, 4.4], [1.56, 5.5], [1.56, 5.5, '#b02a22'], [1.72, 5.6], [1.78, 5.78], [1.72, 5.95], [1.95, 6.05], [1.98, 6.2], [1.98, 6.2, C.kumkum], [1.9, 6.32], [1.5, 6.65], [0.9, 6.95], [0.3, 7.08], [0.3, 7.08, C.turmeric], [0.34, 7.2], [0.2, 7.4], [0, 7.46]], 4.6, 0.3, 1.4, { seg: 56 })
    for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; k.ball(0.14, '#b02a22', 4.6 + Math.sin(a) * 1.93, 6.36, 1.4 + Math.cos(a) * 1.93, { seg: 8, s: [1, 0.8, 0.5], ry: a }) }
    for (const y of [1.55, 5.1]) k.torus(1.57, 0.05, C.turmeric, 4.6, y, 1.4, { rx: Math.PI / 2, seg: 48 })
    k.box(1.8, 0.4, 0.42, C.ink, 4.6, 4.58, 2.82, { r: 0.1 }); k.sheet((u, v) => [3.55 + v * 2.1, 5.16 - u * 0.28, 2.86 + u * 0.5 - (v * 2 - 1) ** 2 * 0.22], 4, 10, 0.06, '#b02a22')
    k.box(1.5, 1.9, 0.14, '#b02a22', 4.6, 1.8, 2.94, { r: 0.05 }); k.box(1.36, 1.76, 0.16, C.kumkum, 4.6, 1.87, 2.94, { r: 0.04 }); k.ball(0.09, C.brass, 5.1, 2.7, 3.05, { metal: true, seg: 10 }); k.box(0.07, 0.2, 0.06, C.ink, 5.1, 2.42, 3.02, { r: 0 })
    signAt(g, 'Write to me', 1.9, 0.6, [4.6, 4.12, 3.0], { bg: C.white, fg: C.kumkum, radius: 0.06, px: 130 })
    // The postman's bicycle, with a bag
    k.at(0.9, 0.4, 4.0, 0.35, () => {
      const red = C.kumkum
      for (const x of [-0.78, 0.78]) { k.torus(0.5, 0.045, '#232839', x, 0.54, 0, { seg: 34 }); k.torus(0.45, 0.02, C.steel, x, 0.54, 0, { seg: 30, metal: true }); for (let i = 0; i < 9; i++) k.box(0.012, 0.9, 0.012, C.steel, x, 0.09, 0, { rz: (i / 9) * Math.PI, r: 0 }); k.ball(0.06, C.steel, x, 0.54, 0, { seg: 8, metal: true }) }
      const bar = (a: V3, b: V3, r = 0.035, c: string = red) => k.tube([a, b], r, c, { steps: 2, sides: 7 })
      bar([-0.78, 0.54, 0], [-0.1, 0.5, 0]); bar([-0.1, 0.5, 0], [0.56, 1.06, 0]); bar([-0.3, 1.1, 0], [0.54, 1.16, 0]); bar([-0.1, 0.5, 0], [-0.34, 1.26, 0]); bar([-0.78, 0.54, 0], [-0.3, 1.1, 0]); bar([0.78, 0.54, 0], [0.5, 1.36, 0])
      k.tube([[0.3, 1.36, -0.34], [0.5, 1.42, -0.2], [0.52, 1.42, 0.2], [0.3, 1.36, 0.34]], 0.028, C.steel, { metal: true, steps: 14 }); k.ball(0.18, C.ink, -0.36, 1.3, 0, { s: [1.3, 0.4, 0.8], seg: 12 })
      k.torus(0.13, 0.025, C.ink, -0.1, 0.5, 0.06, { seg: 16 }); k.box(0.5, 0.4, 0.5, '#8f5430', -0.86, 1.0, 0, { r: 0.06 }); k.box(0.54, 0.14, 0.54, '#7a4526', -0.86, 1.3, 0, { r: 0.05 }); k.box(0.3, 0.2, 0.04, C.white, -0.86, 1.36, 0.1, { rx: -0.4, r: 0 })
      k.box(0.6, 0.04, 0.3, C.steel, -0.82, 1.04, 0, { r: 0, metal: true })
    })
    // Parcels and a hanging scale
    for (const [x, y, z, s, c] of [[-6.4, 0.4, 3.5, 0.9, '#c79a62'], [-5.7, 0.4, 3.9, 0.6, '#b4854d'], [-6.3, 1.3, 3.5, 0.6, '#d6ac74']] as const) { k.box(s, s, s, c, x, y, z, { r: 0.03 }); k.box(s * 1.02, s * 1.02, 0.08, C.kumkum, x, y - 0.005, z, { r: 0 }); k.box(0.08, s * 1.02, s * 1.02, C.kumkum, x, y - 0.005, z, { r: 0 }) }
    doll(k, 2.4, 4.2, C.indigo, C.turmeric, 0.4, 1, 'woman', 0.5); doll(k, -0.9, 4.4, '#c9a468', C.kumkum, 0.4, 1, 'man', 0.2)
    pot(k, -0.2, 0.4, 2.6, 1, 1); pot(k, 7, 0.4, 3.4, 1.1, 0); bench(k, 6.4, -2.2, 0)
    // A letter keeps finding the slot.
    const ek = new Kit(); ek.box(1.3, 0.86, 0.08, C.white, 0, -0.43, 0, { r: 0.03 })
    const flap = new THREE.Shape(); flap.moveTo(-0.62, 0.4); flap.lineTo(0, -0.06); flap.lineTo(0.62, 0.4); flap.closePath()
    ek.extrude(flap, 0.06, C.rose, 0, 0, 0.05, { bevel: 0.01 }); ek.turned([[0, 0, C.kumkum], [0.13, 0], [0.14, 0.03], [0.1, 0.05], [0, 0.04]], 0, -0.06, 0.08, { rx: Math.PI / 2, seg: 18 })
    const env = ek.build(); g.add(env)
    ticks.push((t, _d, still) => {
      const u = still ? 0.4 : (t * 0.2) % 1
      const e = Math.min(1, u / 0.7), s = e * e * (3 - 2 * e)
      env.position.set(lerp(1.4, 4.6, s), lerp(2.4, 4.86, s) + Math.sin(s * Math.PI) * 2.4, lerp(5.6, 3.1, s) - (u > 0.7 ? (u - 0.7) * 4 : 0))
      env.rotation.set(lerp(0.1, -1.4, Math.max(0, s * 2 - 1)), (1 - s) * 2, Math.sin(t * 2) * (1 - s) * 0.3)
      env.scale.setScalar(u > 0.9 || u < 0.02 ? 0.001 : 1)
    })
  },
}

export interface PlaceObject { id: PlaceId; group: THREE.Group; hit: THREE.Mesh; marker: THREE.Group; ticks: Tick[]; near: THREE.Group; far: THREE.Group }

/** Soft dark under each building, where little light reaches. */
const under = dress(new THREE.MeshLambertMaterial({ color: '#2b3a2a', transparent: true, opacity: 0.4, depthWrite: false }), 'under', 'vec2 q = abs( vL.xz ); diffuseColor.a *= ( 1. - smoothstep( .74, 1., q.x ) ) * ( 1. - smoothstep( .74, 1., q.y ) );')
const underGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)

export async function buildPlaces(): Promise<PlaceObject[]> {
  const made: PlaceObject[] = []
  for (const p of PLACES) {
    await breathe()
    const s = SPOTS[p.id]
    const group = new THREE.Group(), kit = new Kit(), ticks: Tick[] = []
    build[p.id](group, kit, ticks)
    const near = kit.build(false)
    // The same building twice more: simpler for far off, and in plain shapes only to cast the shadow.
    const low = new Kit(2), mid = new Kit(1)
    await breathe()
    quiet.on = true; for (const other of [low, mid]) build[p.id](new THREE.Group(), other, []); quiet.on = false
    const far = mid.build(false), cast = low.build(true, shade)
    for (const o of [near, far, cast]) { o.matrixAutoUpdate = false; group.add(o) }
    group.position.set(s.origin[0], 0, s.origin[1])
    group.rotation.y = s.ry
    group.updateMatrix(); group.matrixAutoUpdate = false
    const dark = new THREE.Mesh(underGeo, under)
    dark.scale.set(s.hit[0] * 0.62 + 1, 1, s.hit[2] * 0.62 + 1.6); dark.position.set(0, 0.022, 0.4)
    group.add(dark)
    const hit = new THREE.Mesh(new THREE.BoxGeometry(...s.hit), new THREE.MeshBasicMaterial({ visible: false }))
    hit.position.y = s.hit[1] / 2
    hit.userData.place = p.id
    group.add(hit)
    group.updateMatrixWorld(true)
    // A spinning-top marker hovers over each stop.
    const mk = new Kit()
    mk.turned([[0, 0, p.color], [0.34, 0.5], [0.62, 1], [0.62, 1, C.white], [0.64, 1.14], [0.64, 1.14, p.color], [0.5, 1.4], [0.5, 1.4, C.turmeric], [0.16, 1.5], [0.12, 1.9], [0, 1.95]], 0, 0, 0, { seg: 26, smooth: 2 })
    const marker = mk.build()
    marker.position.set(s.stop[0], 3.2, s.stop[1])
    made.push({ id: p.id, group, hit, marker, ticks, near, far })
  }
  return made
}
