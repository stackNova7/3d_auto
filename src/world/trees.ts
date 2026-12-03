// The trees, bushes and grass of the city.
import * as THREE from 'three'
import { BOARD, HALF, inLandmark, inPlace, inView, LAKE, METRO_X, PAVE, RING, roadDist, ROUND } from './layout'
import { C, foliageMany, Kit, rng, shade, SHADE_LAYER, type V3 } from './kit'
import { alongRoads } from './roads'
import type { Box, Circle } from './city'

const BARK = '#7d5236', BARK2 = '#a87650'

/** A scalloped skirt of leaves. */
function skirt(k: Kit, y0: number, y1: number, r0: number, r1: number, color: string, top: string, lobes: number, turn: number, n: number) {
  const ring = (y: number, r: number, wave: number): V3[] => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, s = 1 + wave * Math.cos(lobes * a + turn)
    return [Math.cos(a) * r * s, y - wave * Math.cos(lobes * a + turn) * 0.5, Math.sin(a) * r * s]
  })
  const m = (u: number) => y0 + (y1 - y0) * u
  k.loft([ring(m(0), r0 * 0.94, 0.09), ring(m(0.06), r0, 0.08), ring(m(0.4), r0 * 0.86 + r1 * 0.14, 0.05), ring(m(0.75), r0 * 0.45 + r1 * 0.55, 0.02), ring(y1, r1, 0)], color, { top })
}

/** A frond that arches out and droops. */
function frond(k: Kit, x: number, y: number, z: number, a: number, len: number, rise: number, wide: number, color: string, folds = 0) {
  const c = Math.cos(a), s = Math.sin(a)
  k.sheet((u, v) => {
    const w = v * 2 - 1
    const saw = folds ? 1 - 0.22 * Math.abs(Math.sin(u * folds)) : 1
    const half = wide * Math.sin(Math.PI * Math.min(1, u * 0.92 + 0.08)) ** 0.7 * saw
    const out = len * u, up = rise * Math.sin(u * 2.4) - u * u * len * 0.34 - Math.abs(w) * half * 0.42
    return [x + c * out - s * w * half, y + up, z + s * out + c * w * half]
  }, folds ? 11 : 6, 2, 0.02, color)
}

const TREES = {
  // Tabebuia, the pink trees of a Bengaluru spring.
  tabebuia(k: Kit, far: boolean) {
    k.turned([[0.36, 0, BARK], [0.24, 0.18], [0.17, 0.7], [0.15, 1.5], [0.2, 2.1]], 0, 0, 0, { seg: 12, smooth: 3, top: BARK2 })
    if (!far) for (const [a, l] of [[0.3, 1], [2.3, 0.9], [4.3, 1.05]]) k.tube([[0, 1.6, 0], [Math.cos(a) * 0.4 * l, 2.2, Math.sin(a) * 0.4 * l], [Math.cos(a) * 0.95 * l, 2.8, Math.sin(a) * 0.95 * l]], 0.085, BARK, { steps: 6, sides: 6 })
    const puffs: [number, number, number, number][] = [[0, 3.3, 0, 1.25], [1.0, 3.0, 0.35, 0.92], [-0.85, 3.1, 0.6, 0.9], [-0.6, 2.9, -0.85, 0.86], [0.55, 2.95, -0.9, 0.84], [0.15, 4.2, 0.1, 0.85], [0.1, 2.75, 1.0, 0.72]]
    const rand = rng(3)
    puffs.forEach(([x, y, z, r], i) => {
      k.clump(r, C.pinkDeep, i % 2 ? C.rose : '#f9a9cb', x, y, z, { detail: far ? 1 : 3, seed: i * 2.1, amp: 0.1 })
      for (let j = 0; j < (far ? 3 : 9); j++) {
        const a = rand() * 6.28, e = rand() * 2.2 - 0.6
        k.geo(new THREE.IcosahedronGeometry((far ? 0.16 : 0.1) + rand() * 0.07, 0), j % 3 ? '#ffd3e5' : C.pink, x + Math.cos(a) * Math.cos(e) * r * 1.05, y + Math.sin(e) * r * 1.05, z + Math.sin(a) * Math.cos(e) * r * 1.05)
      }
    })
  },
  // Rain tree: a wide umbrella on a forked trunk.
  rain(k: Kit, far: boolean) {
    k.turned([[0.62, 0, BARK], [0.4, 0.2], [0.28, 0.8], [0.26, 1.6], [0.34, 2.2]], 0, 0, 0, { seg: 14, smooth: 3, top: BARK2 })
    if (!far) for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; k.tube([[0, 1.7, 0], [Math.cos(a) * 0.6, 2.4, Math.sin(a) * 0.6], [Math.cos(a) * 1.5, 2.95, Math.sin(a) * 1.5]], 0.11, BARK, { steps: 7, sides: 6 }) }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; k.clump(1.06, '#22693c', C.leaf, Math.cos(a) * 1.65, 3.15 + (i % 2) * 0.16, Math.sin(a) * 1.65, { detail: far ? 1 : 3, seed: i, amp: 0.1, s: [1.1, 0.62, 1.1] }) }
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + 0.5; k.clump(0.98, '#2f8a4b', C.lime, Math.cos(a) * 0.72, 3.85, Math.sin(a) * 0.72, { detail: far ? 1 : 2, seed: i + 9, amp: 0.1, s: [1.1, 0.64, 1.1] }) }
    k.clump(0.85, C.leaf, '#b4d65c', 0.05, 4.32, 0, { detail: far ? 1 : 2, seed: 4, s: [1.1, 0.6, 1.1] })
  },
  // Gulmohar in flower.
  gulmohar(k: Kit, far: boolean) {
    k.turned([[0.5, 0, BARK], [0.3, 0.25], [0.22, 1], [0.24, 1.9]], 0, 0, 0, { seg: 12, smooth: 3, top: BARK2 })
    if (!far) for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; k.tube([[0, 1.5, 0], [Math.cos(a) * 0.5, 2.2, Math.sin(a) * 0.5], [Math.cos(a) * 1.3, 2.75, Math.sin(a) * 1.3]], 0.09, BARK, { steps: 7, sides: 6 }) }
    const rand = rng(12)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * 6.28, x = Math.cos(a) * 1.35, z = Math.sin(a) * 1.35, y = 2.95 + (i % 2) * 0.2
      k.clump(0.95, '#2c7a44', '#e4542f', x, y, z, { detail: far ? 1 : 2, seed: i * 1.3, amp: 0.1, s: [1.1, 0.62, 1.1] })
      for (let j = 0; j < (far ? 2 : 8); j++) { const b = rand() * 6.28, r = rand() * 0.9; k.geo(new THREE.IcosahedronGeometry(0.1 + rand() * 0.06, 0), j % 2 ? '#ff7a3d' : C.kumkum, x + Math.cos(b) * r, y + 0.56 - r * 0.28, z + Math.sin(b) * r) }
    }
    k.clump(1.15, '#3f8d48', '#f0683a', 0, 3.5, 0, { detail: far ? 1 : 2, seed: 7, s: [1.1, 0.62, 1.1] })
  },
  // Ashoka: a tall spindle of drooping skirts.
  ashoka(k: Kit, far: boolean) {
    k.turned([[0.24, 0, BARK], [0.15, 0.2], [0.13, 0.9]], 0, 0, 0, { seg: 10 })
    const n = far ? 5 : 7
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), y = 0.55 + u * 4.2, r = 0.84 * (1 - u * 0.74)
      skirt(k, y, y + 1.15 - u * 0.2, r, r * 0.28, i % 2 ? '#1c7a4e' : '#1a6f48', i % 2 ? '#47ad6b' : '#3a9f62', 7, i * 0.9, far ? 11 : 24)
    }
    k.turned([[0.2, 0, '#2f9a63'], [0.1, 0.4], [0, 0.7]], 0, 5.4, 0, { seg: 12, smooth: 3 })
  },
  palm(k: Kit, far: boolean) {
    const at = (u: number): V3 => [Math.sin(u * 1.2) * 0.75, u * 4.4, Math.sin(u * 2) * 0.12]
    k.tube(Array.from({ length: 8 }, (_, i) => at(i / 7)), 0.17, BARK2, { steps: far ? 7 : 22, sides: far ? 5 : 9 })
    k.turned([[0.36, 0, BARK], [0.22, 0.24], [0.17, 0.6]], 0, 0, 0, { seg: 12 })
    if (!far) for (let i = 1; i < 13; i++) { const [x, y, z] = at(i / 13); k.geo(new THREE.TorusGeometry(0.175, 0.03, 4, 10), i % 2 ? BARK : '#8d6140', x, y, z, { rx: Math.PI / 2 }) }
    const [tx, ty, tz] = at(1)
    for (let i = 0; i < (far ? 7 : 9); i++) frond(k, tx, ty, tz, (i / 9) * 6.28 + 0.2, 2.1 + (i % 3) * 0.2, 0.75 + (i % 2) * 0.25, 0.4, i % 2 ? '#2b8f55' : '#57b05a', far ? 0 : 22)
    for (let i = 0; i < (far ? 3 : 5); i++) frond(k, tx, ty, tz, i * 1.26, 1.4, 1.3, 0.3, '#7cc25a', far ? 0 : 16)
    for (let i = 0; i < 6; i++) k.geo(new THREE.IcosahedronGeometry(0.19, 1), i % 2 ? '#86a83c' : '#b48b3f', tx + Math.cos(i * 1.05) * 0.24, ty - 0.18, tz + Math.sin(i * 1.05) * 0.24)
  },
  // A clump of banana plants.
  banana(k: Kit, far: boolean) {
    for (const [x, z, s] of [[0, 0, 1], [0.6, 0.4, 0.75], [-0.5, 0.5, 0.62]]) k.at(x, 0, z, x * 5, () => {
      k.turned([[0.2, 0, '#8a9a4a'], [0.16, 0.6], [0.11, 1.7]], 0, 0, 0, { seg: 10, top: '#b6c46a' })
      for (let i = 0; i < 6; i++) frond(k, 0, 1.6, 0, i * 1.05, 1.5, 1.15, 0.3, i % 2 ? '#4fae57' : '#8ccb57')
      if (s === 1 && !far) for (let i = 0; i < 9; i++) k.tube([[0.2, 1.42 - Math.floor(i / 5) * 0.2, 0], [0.34, 1.36 - Math.floor(i / 5) * 0.2, (i % 5 - 2) * 0.08], [0.4, 1.5 - Math.floor(i / 5) * 0.2, (i % 5 - 2) * 0.11]], 0.04, '#e9d24a', { steps: 4, sides: 5 })
    }, s)
  },
}
type Tree = keyof typeof TREES

/** Plants of one kind. Each frame the ones in view are drawn, fully up close and simply far off. */
class Patch {
  private at: Float32Array
  private near: THREE.InstancedMesh
  private far?: THREE.InstancedMesh
  private m: THREE.Matrix4[]

  constructor(group: THREE.Group, private list: [number, number, number, number][], near: THREE.BufferGeometry, far: THREE.BufferGeometry | null, private reach: number, private tall: number) {
    const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
    this.m = list.map(([x, z, s, a]) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s)))
    this.at = new Float32Array(list.length * 2)
    list.forEach(([x, z], i) => { this.at[i * 2] = x; this.at[i * 2 + 1] = z })
    const mesh = (g: THREE.BufferGeometry) => {
      const o = new THREE.InstancedMesh(g, foliageMany, Math.max(1, list.length))
      o.matrixAutoUpdate = false
      o.frustumCulled = false; o.receiveShadow = true; o.count = 0
      group.add(o)
      return o
    }
    this.near = mesh(near)
    if (far) this.far = mesh(far)
  }

  view(cam: THREE.Vector3, frustum: THREE.Frustum, ball: THREE.Sphere) {
    let n = 0, f = 0
    for (let i = 0; i < this.list.length; i++) {
      const x = this.at[i * 2], z = this.at[i * 2 + 1], s = this.list[i][2]
      const d = Math.hypot(x - cam.x, z - cam.z)
      const close = d < this.reach
      if (!close && !this.far) continue
      ball.center.set(x, (this.tall / 2) * s, z); ball.radius = this.tall * 0.62 * s + 1.2
      if (!frustum.intersectsSphere(ball)) continue
      if (close) this.near.setMatrixAt(n++, this.m[i]); else this.far!.setMatrixAt(f++, this.m[i])
    }
    const done = (o: THREE.InstancedMesh, c: number) => { o.count = c; o.visible = c > 0; if (c) { o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.addUpdateRange(0, c * 16); o.instanceMatrix.needsUpdate = true } }
    done(this.near, n)
    if (this.far) done(this.far, f)
  }
}

const SHADES: Record<Tree, (k: Kit) => void> = {
  tabebuia: (k) => { k.cyl(0.15, 0.2, 2.6, C.bark, 0, 0, 0, { seg: 5 }); k.geo(new THREE.IcosahedronGeometry(1.35, 1), C.pink, 0, 3.1, 0, { s: [1.1, 0.9, 1.1] }) },
  rain: (k) => { k.cyl(0.22, 0.35, 2.6, C.bark, 0, 0, 0, { seg: 5 }); k.geo(new THREE.IcosahedronGeometry(2.1, 1), C.leaf, 0, 3.4, 0, { s: [1.08, 0.36, 1.08] }) },
  gulmohar: (k) => { k.cyl(0.2, 0.3, 2.4, C.bark, 0, 0, 0, { seg: 5 }); k.geo(new THREE.IcosahedronGeometry(1.8, 1), C.leaf, 0, 3.1, 0, { s: [1.06, 0.4, 1.06] }) },
  ashoka: (k) => { k.geo(new THREE.ConeGeometry(0.7, 5, 8), C.leaf, 0, 3, 0) },
  palm: (k) => { k.cyl(0.12, 0.16, 4.4, C.bark, 0.3, 0, 0, { seg: 5 }); for (let i = 0; i < 5; i++) k.box(2.2, 0.04, 0.5, C.leaf, 0.7 + Math.cos(i * 1.26) * 1, 4.35, Math.sin(i * 1.26) * 1, { ry: -i * 1.26, r: 0 }) },
  banana: (k) => { k.cyl(0.12, 0.16, 1.7, C.leaf, 0, 0, 0, { seg: 5 }); k.geo(new THREE.IcosahedronGeometry(1, 0), C.leaf, 0, 1.8, 0, { s: [1.1, 0.4, 1.1] }) },
}

export function buildTrees(group: THREE.Group, circles: Circle[], houses: Box[]) {
  const rand = rng(21)
  const spots: Record<Tree, [number, number, number, number][]> = { tabebuia: [], rain: [], gulmohar: [], ashoka: [], palm: [], banana: [] }
  const taken: [number, number, number][] = []
  const free = (x: number, z: number, road = HALF + 1.3) =>
    Math.abs(x) < BOARD.hx - 6 && Math.abs(z) < BOARD.hz - 6 && roadDist(x, z) > road && !inPlace(x, z) && !inLandmark(x, z) && Math.hypot(x, z) > ROUND + HALF + 1 &&
    Math.abs(x - METRO_X) > 6 && !houses.some((b) => Math.abs(b.x - x) < b.hw + 1.4 && Math.abs(b.z - z) < b.hd + 1.4) &&
    !circles.some((c) => c.r > 5 && Math.hypot(c.x - x, c.z - z) < c.r)
  const put = (type: Tree, x: number, z: number, s: number, gap: number) => {
    if (!free(x, z) || inView(x, z)) return
    if (taken.some(([tx, tz, g]) => Math.hypot(tx - x, tz - z) < Math.max(g, gap))) return
    taken.push([x, z, gap])
    spots[type].push([x, z, s, rand() * 6.28])
    circles.push({ x, z, r: 0.45 * s })
  }
  // An avenue of pink trees, with ashokas on the north road.
  alongRoads(8.5, HALF + PAVE - 0.3, (x, z) => put(z < -38 ? 'ashoka' : rand() < 0.72 ? 'tabebuia' : 'rain', x, z, 0.85 + rand() * 0.3, 5))
  // Coconut palms around the lake.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + rand() * 0.1
    const x = LAKE.x + Math.cos(a) * (LAKE.rx + 4.2), z = LAKE.z + Math.sin(a) * (LAKE.rz + 4.2)
    if (x > 64 || Math.abs(z - LAKE.z) > 16) put('palm', x, z, 0.9 + rand() * 0.4, 4)
  }
  // Parks and the land outside the ring.
  for (let i = 0; i < 900; i++) {
    const x = (rand() * 2 - 1) * (BOARD.hx - 7), z = (rand() * 2 - 1) * (BOARD.hz - 7)
    const inside = Math.abs(x) < RING.hx && Math.abs(z) < RING.hz
    if (roadDist(x, z) < (inside ? 8 : 10)) continue
    const p = rand()
    put(p < 0.3 ? 'rain' : p < 0.5 ? 'tabebuia' : p < 0.64 ? 'gulmohar' : p < 0.8 ? 'ashoka' : p < 0.9 ? 'palm' : 'banana', x, z, 0.8 + rand() * 0.5, inside ? 5.5 : 6.5)
  }
  const patches: Patch[] = []
  for (const [name, list] of Object.entries(spots) as [Tree, [number, number, number, number][]][]) {
    const make = (far: boolean) => { const k = new Kit(); TREES[name](k, far); return k.merged() }
    patches.push(new Patch(group, list, make(false), make(true), name === 'ashoka' ? 30 : 26, 5.4))
    const k = new Kit()
    SHADES[name](k)
    const cast = new THREE.InstancedMesh(k.merged(), shade, list.length)
    cast.layers.set(SHADE_LAYER); cast.matrixAutoUpdate = false
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0)
    list.forEach(([x, z, s, a], i) => cast.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0, z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s))))
    cast.castShadow = true
    group.add(cast)
  }

  /* ---- undergrowth ---- */
  const bush: [number, number, number, number][] = [], tuft: typeof bush = [], daisy: typeof bush = []
  for (let i = 0; i < 200; i++) {
    const x = (rand() * 2 - 1) * (BOARD.hx - 6), z = (rand() * 2 - 1) * (BOARD.hz - 6)
    if (free(x, z, HALF + PAVE + 0.8) && !inView(x, z, 1.5)) bush.push([x, z, 0.6 + rand() * 0.6, rand() * 6.28])
  }
  for (let i = 0; i < (window.matchMedia('(pointer: coarse)').matches ? 900 : 2600); i++) {
    const x = (rand() * 2 - 1) * (BOARD.hx - 4), z = (rand() * 2 - 1) * (BOARD.hz - 4)
    if (!free(x, z, HALF + PAVE + 0.4)) continue
    ;(rand() < 0.76 ? tuft : daisy).push([x, z, 0.7 + rand() * 0.7, rand() * 6.28])
  }
  const b = new Kit()
  b.clump(0.62, '#1f6b40', '#5fb457', 0, 0.36, 0, { detail: 2, seed: 2, s: [1, 0.8, 1] }); b.clump(0.46, '#23774a', '#8cc84f', 0.5, 0.26, 0.2, { detail: 2, seed: 5, s: [1, 0.8, 1] }); b.clump(0.42, '#1f6b40', '#5fb457', -0.42, 0.24, 0.26, { detail: 2, seed: 8, s: [1, 0.8, 1] })
  for (let i = 0; i < 14; i++) { const a = i * 2.4; b.geo(new THREE.IcosahedronGeometry(0.075, 0), i % 3 ? C.kumkum : C.turmeric, Math.cos(a) * 0.5, 0.5 + (i % 4) * 0.1, Math.sin(a) * 0.46) }
  patches.push(new Patch(group, bush, b.merged(), null, 62, 1.2))
  const t = new Kit()
  for (let i = 0; i < 6; i++) { const a = i * 1.05; t.geo(new THREE.ConeGeometry(0.035, 0.34, 4), '#5d9a4a', Math.cos(a) * 0.1, 0.15, Math.sin(a) * 0.1, { rz: -Math.cos(a) * 0.45, rx: Math.sin(a) * 0.45, top: '#a9d471' }) }
  patches.push(new Patch(group, tuft, t.merged(), null, 30, 0.5))
  for (const [i, col] of [C.white, C.turmeric, C.pink].entries()) {
    const d = new Kit()
    for (const [x, z, h] of [[0, 0, 0.3], [0.14, 0.1, 0.22], [-0.12, 0.12, 0.25]]) {
      d.cyl(0.012, 0.016, h, '#5d9a4a', x, 0, z, { seg: 4 })
      for (let j = 0; j < 5; j++) { const a = j * 1.257; d.geo(new THREE.SphereGeometry(0.05, 5, 4), col, x + Math.cos(a) * 0.05, h, z + Math.sin(a) * 0.05, { s: [1, 0.5, 1] }) }
      d.geo(new THREE.SphereGeometry(0.035, 5, 4), col === C.turmeric ? C.orange : C.turmeric, x, h + 0.02, z)
    }
    patches.push(new Patch(group, daisy.filter((_, j) => j % 3 === i), d.merged(), null, 34, 0.5))
  }
  const frustum = new THREE.Frustum(), m4 = new THREE.Matrix4(), ball = new THREE.Sphere()
  const view = (cam: THREE.Camera) => {
    frustum.setFromProjectionMatrix(m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    for (const p of patches) p.view(cam.position, frustum, ball)
  }
  return { taken, pink: spots.tabebuia, view }
}
