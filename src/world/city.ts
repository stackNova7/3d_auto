// Ground, trees, houses, hills, metro: everything that is not a destination.
import * as THREE from 'three'
import { house, type Level } from './houses'
import { C, dress, foliage, Kit, rng, roundedRect, shade, type Profile, breathe } from './kit'
import { BAY, BOARD, HALF, inLandmark, inPlace, inView, LAKE, METRO_X, roadDist, ROUND } from './layout'
import { alongRoads } from './roads'
import { buildBus, buildGopuram, buildLake, buildSkyLife, buildStreetLife } from './scenery'
import { signAt } from './signs'
import { buildTrees } from './trees'

export interface Circle { x: number; z: number; r: number }
export interface Box { x: number; z: number; hw: number; hd: number }
export type Tick = (t: number, dt: number, still: boolean) => void

export interface City {
  group: THREE.Group; circles: Circle[]; boxes: Box[]; ticks: Tick[]
  /** Choose what is worth drawing from here. */
  view: (cam: THREE.Camera) => void
}

const inLake = (x: number, z: number, pad = 0) => ((x - LAKE.x) / (LAKE.rx + pad)) ** 2 + ((z - LAKE.z) / (LAKE.rz + pad)) ** 2 < 1

/* ---------- board ---------- */

// Grain along the board, and a lawn that is never one flat green.
const PLANK = 'float g = n3( vec3( vW.x * .22, vW.y * 3.2, vW.z * .22 ) ) * .6 + n3( vW * vec3( .8, 9., .8 ) ) * .4; c *= 1. + ( g - .5 ) * .34; dGloss = ( g - .5 ) * .3;'
const GRASS = `
  float g = n3( vec3( vW.x, 0., vW.z ) * .09 ) * .55 + n3( vec3( vW.x, 3., vW.z ) * .45 ) * .3 + n3( vec3( vW.x, 7., vW.z ) * 2.6 ) * .15;
  float f = n3( vec3( vW.x * 9., 1., vW.z * 9. ) );
  c *= .86 + g * .34; c = mix( c, c * vec3( 1.12, 1.06, .82 ), smoothstep( .5, .75, g ) ); c *= 1. + ( f - .5 ) * .2 * near;`

function buildBoard(group: THREE.Group) {
  const slab = (w: number, d: number, r: number, h: number, y: number, color: string, rough: number, key: string, look: string) => {
    const g = new THREE.ExtrudeGeometry(roundedRect(w, d, r), { depth: h, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3, curveSegments: 10 })
    g.rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(g, key === 'grass' ? dress(new THREE.MeshLambertMaterial({ color }), key, look, 0, 0.3) : dress(new THREE.MeshStandardMaterial({ color, roughness: rough, envMapIntensity: 0.3 }), key, look))
    m.renderOrder = 1
    m.position.y = y
    m.receiveShadow = true
    group.add(m)
  }
  slab(BOARD.hx * 2 + 4, BOARD.hz * 2 + 4, 16, 5, -7.6, C.woodDark, 0.5, 'plank', PLANK)
  slab(BOARD.hx * 2 + 1, BOARD.hz * 2 + 1, 14, 1.4, -2.0, C.wood, 0.45, 'plank', PLANK)
  slab(BOARD.hx * 2 - 2, BOARD.hz * 2 - 2, 13, 0.6, -1.1, C.grass, 0.95, 'grass', GRASS)
  // Painted lawns, a shade apart, so the ground is not one flat green.
  const rand = rng(4)
  const geo = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2)
  const spots: [number, number, number, number][] = []
  for (let i = 0; i < 70; i++) {
    const x = (rand() * 2 - 1) * (BOARD.hx - 10), z = (rand() * 2 - 1) * (BOARD.hz - 10), r = 3 + rand() * 8
    if (!inLake(x, z, r)) spots.push([x, z, r, r * (0.6 + rand() * 0.5)])
  }
  const m = new THREE.InstancedMesh(geo, dress(new THREE.MeshLambertMaterial({ color: C.grassDark, transparent: true, opacity: 0.45, depthWrite: false }), 'lawn', '', 0, 0.2), spots.length)
  const m4 = new THREE.Matrix4()
  spots.forEach(([x, z, a, b], i) => m.setMatrixAt(i, m4.makeScale(a, 1, b).setPosition(x, 0.012, z)))
  m.receiveShadow = true
  group.add(m)
  // Roundabout island
  const k = new Kit()
  k.cyl(ROUND - HALF - 0.1, ROUND - HALF, 0.28, C.grass, 0, 0, 0, { seg: 64 })
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * Math.PI * 2
    const x = Math.cos(a) * 8.9, z = Math.sin(a) * 8.9, col = i % 3 === 0 ? C.pink : i % 3 === 1 ? C.turmeric : C.kumkum
    k.clump(0.42, '#1f6b40', C.leaf, x, 0.42, z, { detail: 2, seed: i, s: [1, 0.85, 1] })
    for (let j = 0; j < 8; j++) { const b = j * 2.4, r = 0.12 + (j % 3) * 0.12; k.geo(new THREE.IcosahedronGeometry(0.1, 0), j % 4 ? col : C.white, x + Math.cos(b) * r, 0.74 - r * 0.5, z + Math.sin(b) * r) }
  }
  k.torus(ROUND - HALF - 0.7, 0.14, C.stone, 0, 0.3, 0, { rx: Math.PI / 2, seg: 72 })
  group.add(k.build(false, foliage))
}

/* ---------- houses ---------- */

function buildHouses(group: THREE.Group, boxes: Box[]) {
  const rand = rng(77)
  // One batch per block of the city, so blocks out of sight cost nothing.
  const kits = new Map<string, Record<Level, Kit> & { x: number; z: number; n: number }>()
  const done: [number, number][] = []
  const clear = (x: number, z: number) =>
    !inPlace(x, z, 5) && !inLandmark(x, z, 4) && !inView(x, z, 6) && !inLake(x, z, 8) && Math.abs(x - METRO_X) > 9 && roadDist(x, z) > 10.5 &&
    Math.abs(x) < BOARD.hx - 10 && Math.abs(z) < BOARD.hz - 9 && done.every(([a, b]) => Math.hypot(a - x, b - z) > 10.5)
  const put = (x: number, z: number, ry: number) => {
    if (!clear(x, z)) return
    done.push([x, z])
    const key = `${Math.round(x / 44)},${Math.round(z / 50)}`
    if (!kits.has(key)) kits.set(key, { near: new Kit(), far: new Kit(), shade: new Kit(), x: 0, z: 0, n: 0 })
    const block = kits.get(key)!, seed = Math.floor(rand() * 1e6)
    for (const level of ['near', 'far', 'shade'] as const) block[level].at(x, 0, z, ry, () => house(block[level], rng(seed), level))
    block.x += x; block.z += z; block.n++
    boxes.push({ x, z, hw: 4, hd: 3.8 })
  }
  // Rows that face the ring road, then a looser second row.
  for (let x = -42; x <= 42; x += 11) { put(x, 48, Math.PI); put(x, -48, 0); put(x + 5, 61, Math.PI); put(x + 5, -62, 0) }
  for (let z = -30; z <= 30; z += 11) { put(60, z, -Math.PI / 2); put(-59, z, Math.PI / 2) }
  for (let i = 0; i < 120; i++) put((rand() * 2 - 1) * 86, (rand() * 2 - 1) * 68, Math.floor(rand() * 4) * Math.PI / 2)
  const blocks = [...kits.values()].map((b) => {
    const near = b.near.build(false), far = b.far.build(false), cast = b.shade.build(true, shade)
    for (const o of [near, far, cast]) { o.matrixAutoUpdate = false; group.add(o) }
    return { near, far, x: b.x / b.n, z: b.z / b.n }
  })
  return (cam: THREE.Camera) => {
    for (const b of blocks) {
      const close = Math.hypot(b.x - cam.position.x, b.z - cam.position.z) < 40
      b.near.visible = close; b.far.visible = !close
    }
  }
}

/* ---------- hills ---------- */

function buildHills(group: THREE.Group, circles: Circle[]) {
  const k = new Kit()
  const hill = (x: number, z: number, s: number, a: string, b: string, c: string) => {
    const p: Profile = [[s, -0.2, a], [s * 0.94, s * 0.16], [s * 0.8, s * 0.36], [s * 0.8, s * 0.36, b], [s * 0.6, s * 0.56], [s * 0.6, s * 0.56, c], [s * 0.34, s * 0.7], [0, s * 0.76]]
    k.turned(p, x, 0, z, { seg: 56, smooth: 3 })
    for (let i = 0; i < 9; i++) { const t = i * 2.4 + x, r = s * (0.34 + (i % 3) * 0.2); k.clump(s * 0.1, '#2f7d46', '#8cc84f', x + Math.cos(t) * r, s * (0.72 - (r / s) ** 2 * 0.66), z + Math.sin(t) * r, { detail: 2, seed: i, s: [1, 0.9, 1] }) }
    circles.push({ x, z, r: s * 0.96 })
  }
  hill(-34, -72, 10, '#5f9b54', '#7fb765', C.lime); hill(-52, -70, 13, '#4c8a55', '#68a862', '#8fc46c')
  hill(44, -73, 9, '#4c8a55', '#68a862', C.lime); hill(58, -70, 14, '#5f9b54', '#7fb765', '#a5cf74'); hill(80, -64, 12, '#4c8a55', '#68a862', C.lime)
  hill(-86, 66, 11, '#5f9b54', '#7fb765', C.lime); hill(86, 64, 12, '#4c8a55', '#68a862', '#8fc46c'); hill(-88, -62, 11, '#5f9b54', '#7fb765', C.lime)
  group.add(k.build(false, foliage))
}

/* ---------- Namma Metro ---------- */

function buildMetro(group: THREE.Group, boxes: Box[], ticks: Tick[]) {
  const k = new Kit()
  const deck = 7
  for (let z = -72; z <= 72; z += 12) {
    k.turned([[1.3, 0, C.stone], [0.9, 0.5], [0.8, deck - 1.6], [1.9, deck - 0.4], [1.9, deck]], METRO_X, 0, z)
    boxes.push({ x: METRO_X, z, hw: 1, hd: 1 })
  }
  k.box(4.6, 0.6, 152, C.stone, METRO_X, deck, 0, { r: 0.1 })
  for (const s of [-1, 1]) {
    k.box(0.3, 0.7, 152, C.white, METRO_X + s * 2.2, deck + 0.5, 0, { r: 0.08 })
    k.box(0.12, 0.14, 152, C.grey, METRO_X + s * 0.6, deck + 0.6, 0, { r: 0.02 })
  }
  // Station
  const sz = -12
  k.box(9, 0.7, 20, C.stone, METRO_X, deck - 0.3, sz, { r: 0.15 })
  for (const s of [-1, 1]) for (let i = -3; i <= 3; i++) k.cyl(0.14, 0.14, 3.6, C.violet, METRO_X + s * 3.8, deck + 0.4, sz + i * 3)
  k.geo(new THREE.CylinderGeometry(5.4, 5.4, 21, 28, 1, true, 0, Math.PI * 0.62), C.violet, METRO_X, deck - 0.3, sz, { rx: Math.PI / 2, rz: 0, ry: 0 })
  for (const s of [-1, 1]) k.box(0.9, deck, 0.9, C.stone, METRO_X + s * 3.6, 0, sz + 8, { r: 0.1 })
  group.add(k.build())
  signAt(group, 'Namma Metro', 9, 1.5, [METRO_X + 4.7, deck + 2, sz], { ry: Math.PI / 2, bg: C.violet, sub: 'ನಮ್ಮ ಮೆಟ್ರೋ', subFont: '"Anek Kn"', split: 0.56, px: 64 })

  // Train
  const train = new THREE.Group()
  for (let c = 0; c < 3; c++) {
    const t = new Kit()
    t.box(2.7, 2.6, 8.4, C.white, 0, 0, 0, { r: 0.4 })
    t.box(2.78, 0.5, 8.2, C.violet, 0, 0.35, 0, { r: 0.1 })
    t.box(2.78, 0.95, 7.6, C.indigo, 0, 1.15, 0, { r: 0.1 })
    for (let i = -2; i <= 2; i++) t.box(2.82, 0.75, 1.1, '#ffe7a6', 0, 1.25, i * 1.5, { r: 0.06, glow: true })
    const g = t.build(false)
    g.position.z = (c - 1) * 8.7
    train.add(g)
  }
  train.position.set(METRO_X, deck + 0.72, -90)
  group.add(train)
  ticks.push((t, _dt, still) => {
    // Pull in, wait at the platform, pull out.
    const u = (t % 26) / 26
    const ease = (v: number) => v * v * (3 - 2 * v)
    const z = u < 0.36 ? -150 + 138 * ease(u / 0.36) * 1 : u < 0.52 ? -12 : -12 + 170 * ease((u - 0.52) / 0.48)
    train.position.z = still ? -12 : z
    train.visible = still || Math.abs(train.position.z) < 64
  })
}

/* ---------- street furniture ---------- */

function buildStreet(group: THREE.Group, circles: Circle[], trees: [number, number, number][]) {
  const k = new Kit(), cast = new Kit()
  alongRoads(17, HALF + 0.9, (x, z, a) => {
    if (roadDist(x, z) < HALF + 0.5 || inView(x, z, 2) || Math.abs(x - BAY.x) < 8 && z > 38) return
    if (trees.some(([tx, tz]) => Math.hypot(tx - x, tz - z) < 2)) return
    // Lamp post, turned like a chess piece, arm over the road.
    const toRoad = roadDist(x + Math.cos(a), z - Math.sin(a)) < roadDist(x, z) ? 1 : -1
    k.at(x, 0, z, a, () => {
      k.turned([[0.26, 0, C.indigo], [0.26, 0.2], [0.14, 0.4], [0.18, 0.5], [0.09, 0.8], [0.07, 4.2], [0.12, 4.3]], 0, 0, 0, { seg: 10 })
      k.cyl(0.05, 0.05, 1.5, C.indigo, toRoad * 0.75, 4.2 - 0.75 + 0.75 - 0.75, 0, { rz: Math.PI / 2 })
      k.turned([[0, 0, '#ffe9a8'], [0.22, 0.02], [0.28, 0.14]], toRoad * 1.4, 3.98, 0, { seg: 14, glow: true })
      k.turned([[0.3, 0.12, C.turmeric], [0.2, 0.28], [0.05, 0.34], [0, 0.4]], toRoad * 1.4, 3.98, 0, { seg: 14 })
      k.tube([[0, 3.5, 0], [toRoad * 0.5, 4.0, 0], [toRoad * 1.0, 4.2, 0]], 0.03, C.indigo, { steps: 8, sides: 6 })
      k.torus(0.13, 0.03, C.turmeric, 0, 0.82, 0, { rx: Math.PI / 2, seg: 10 })
      k.cyl(0.02, 0.02, 0.7, C.indigo, -toRoad * 0.35, 3.45 - 0.35, 0, { rz: Math.PI / 2, seg: 6 })
      k.box(0.5, 0.42, 0.03, '#f7c92f', -toRoad * 0.4, 2.98, 0, { r: 0 }); k.box(0.5, 0.42, 0.03, C.kumkum, -toRoad * 0.4, 2.56, 0, { r: 0 })
    })
    cast.at(x, 0, z, a, () => { cast.cyl(0.08, 0.16, 4.2, C.indigo, 0, 0, 0, { seg: 5 }); cast.box(1.6, 0.06, 0.06, C.indigo, toRoad * 0.75, 4.1, 0, { r: 0 }); cast.cyl(0.05, 0.28, 0.3, C.indigo, toRoad * 1.4, 4, 0, { seg: 6 }) })
    circles.push({ x, z, r: 0.25 })
  })
  for (const o of [k.build(false), cast.build(true, shade)]) { o.matrixAutoUpdate = false; group.add(o) }
}

/* ---------- petals ---------- */

function buildPetals(group: THREE.Group, ticks: Tick[], trees: [number, number, number, number][]) {
  const N = 260
  const geo = new THREE.PlaneGeometry(0.22, 0.16)
  const mat = new THREE.MeshLambertMaterial({ color: C.pink, side: THREE.DoubleSide, emissive: C.pink, emissiveIntensity: 0.18 })
  const mesh = new THREE.InstancedMesh(geo, mat, N)
  mesh.frustumCulled = false
  const rand = rng(9), m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
  const items = Array.from({ length: N }, () => {
    const [x, z] = trees[Math.floor(rand() * trees.length)]
    return { x: x + (rand() - 0.5) * 4, z: z + (rand() - 0.5) * 4, phase: rand() * 10, speed: 0.35 + rand() * 0.4, spin: rand() * 3 }
  })
  ticks.push((t, _dt, still) => {
    const T = still ? 0 : t
    items.forEach((it, i) => {
      const fall = (T * it.speed + it.phase) % 6
      const y = Math.max(0.1, 4 - fall)
      const down = y <= 0.1
      p.set(it.x + (down ? 0 : Math.sin(T * 0.9 + it.phase) * 0.6) + fall * 0.35, y, it.z + (down ? 0 : Math.cos(T * 0.7 + it.phase) * 0.5))
      if (down) e.set(-Math.PI / 2, 0, it.spin); else e.set(T * it.spin + it.phase, T * 0.8 + it.phase, 0)
      mesh.setMatrixAt(i, m4.compose(p, q.setFromEuler(e), one))
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  group.add(mesh)
}

export async function buildCity(): Promise<City> {
  const group = new THREE.Group()
  const circles: Circle[] = [], boxes: Box[] = [], ticks: Tick[] = []
  buildBoard(group)
  buildHills(group, circles)
  await breathe()
  const houses = buildHouses(group, boxes)
  await breathe()
  const { taken: trees, pink, view } = buildTrees(group, circles, boxes)
  await breathe()
  buildLake(group, ticks)
  buildGopuram(group, boxes)
  await breathe()
  buildBus(group, boxes)
  buildStreetLife(group, circles)
  buildSkyLife(group, ticks)
  await breathe()
  buildMetro(group, boxes, ticks)
  buildStreet(group, circles, trees)
  buildPetals(group, ticks, pink)
  group.matrixAutoUpdate = false
  // What is in sight is checked every third frame; the checks allow for the turn in between.
  let n = 0
  return { group, circles, boxes, ticks, view: (cam) => { if (n++ % 3 === 0 || n < 6) { houses(cam); view(cam) } } }
}
