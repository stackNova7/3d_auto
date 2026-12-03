import * as THREE from 'three'
import { C, dress } from './kit'
import { BAY, HALF, PAVE, RING, ROUND, roadDist, SPOTS, type Spot } from './layout'

type P = [number, number]

/* ---------- centre lines ---------- */

function arc(cx: number, cz: number, r: number, a0: number, a1: number, n: number): P[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n
    return [cx + Math.cos(a) * r, cz + Math.sin(a) * r] as P
  })
}

const { hx, hz, r } = RING
const H = Math.PI / 2
// Quarters of the ring, each from a T-junction, round a corner, to the next.
const quarterNE: P[] = [[0, -hz], ...arc(hx - r, -(hz - r), r, -H, 0, 8), [hx, 0]]
const quarterSE: P[] = [[hx, 0], ...arc(hx - r, hz - r, r, 0, H, 8), [0, hz]]
const quarterSW: P[] = [[0, hz], ...arc(-(hx - r), hz - r, r, H, 2 * H, 8), [-hx, 0]]
const quarterNW: P[] = [[-hx, 0], ...arc(-(hx - r), -(hz - r), r, 2 * H, 3 * H, 8), [0, -hz]]

interface Edge { a: string; b: string; pts: P[]; oneWay?: boolean }

const NODES: Record<string, P> = {
  N: [0, -hz], E: [hx, 0], S: [0, hz], W: [-hx, 0],
  rN: [0, -ROUND], rE: [ROUND, 0], rS: [0, ROUND], rW: [-ROUND, 0],
}

// India drives on the left, so the roundabout runs clockwise seen from above.
const EDGES: Edge[] = [
  { a: 'N', b: 'E', pts: quarterNE }, { a: 'E', b: 'S', pts: quarterSE },
  { a: 'S', b: 'W', pts: quarterSW }, { a: 'W', b: 'N', pts: quarterNW },
  { a: 'N', b: 'rN', pts: [NODES.N, NODES.rN] }, { a: 'S', b: 'rS', pts: [NODES.S, NODES.rS] },
  { a: 'E', b: 'rE', pts: [NODES.E, NODES.rE] }, { a: 'W', b: 'rW', pts: [NODES.W, NODES.rW] },
  { a: 'rN', b: 'rE', pts: arc(0, 0, ROUND, -H, 0, 6), oneWay: true },
  { a: 'rE', b: 'rS', pts: arc(0, 0, ROUND, 0, H, 6), oneWay: true },
  { a: 'rS', b: 'rW', pts: arc(0, 0, ROUND, H, 2 * H, 6), oneWay: true },
  { a: 'rW', b: 'rN', pts: arc(0, 0, ROUND, 2 * H, 3 * H, 6), oneWay: true },
]

const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1])
const lengthOf = (pts: P[]) => pts.reduce((s, p, i) => (i ? s + dist(pts[i - 1], p) : 0), 0)

function closest(pts: P[], p: P) {
  let best = { d: Infinity, i: 0, q: pts[0] as P }
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], dx = pts[i + 1][0] - ax, dz = pts[i + 1][1] - az
    const t = Math.min(1, Math.max(0, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz || 1)))
    const q: P = [ax + dx * t, az + dz * t]
    const d = dist(p, q)
    if (d < best.d) best = { d, i, q }
  }
  return best
}

function splitAt(edges: Edge[], p: P, id: string) {
  let bi = 0, best = closest(edges[0].pts, p)
  edges.forEach((e, i) => { const c = closest(e.pts, p); if (c.d < best.d) { best = c; bi = i } })
  const e = edges[bi]
  edges.splice(bi, 1,
    { ...e, b: id, pts: [...e.pts.slice(0, best.i + 1), best.q] },
    { ...e, a: id, pts: [best.q, ...e.pts.slice(best.i + 1)] })
  return best.q
}

/** Left-lane path along the roads from anywhere to a stop. */
export function route(from: P, spot: Spot, heading: number): THREE.Vector3[] {
  const edges = EDGES.map((e) => ({ ...e }))
  const start = splitAt(edges, from, 'start')
  splitAt(edges, spot.stop, 'stop')

  const best: Record<string, { cost: number; via?: Edge; rev?: boolean; from?: string }> = { start: { cost: 0 } }
  const done = new Set<string>()
  for (;;) {
    let id: string | undefined
    for (const k in best) if (!done.has(k) && (id === undefined || best[k].cost < best[id].cost)) id = k
    if (id === undefined || id === 'stop') break
    done.add(id)
    for (const e of edges) {
      for (const rev of [false, true]) {
        if (rev && e.oneWay) continue
        if ((rev ? e.b : e.a) !== id) continue
        const to = rev ? e.a : e.b
        if (to === id) continue
        const len = lengthOf(e.pts)
        let cost = best[id].cost + len
        if (id === 'start' && len > 0.5) {
          // Prefer to set off the way the auto already faces.
          const p = rev ? e.pts[e.pts.length - 2] : e.pts[1]
          const dx = p[0] - start[0], dz = p[1] - start[1]
          if (dx * Math.sin(heading) + dz * Math.cos(heading) < 0) cost += 40
        }
        if (!best[to] || cost < best[to].cost) best[to] = { cost, via: e, rev, from: id }
      }
    }
  }

  const legs: { pts: P[]; lane: number }[] = []
  for (let id = 'stop'; best[id]?.via; id = best[id].from!) {
    const { via, rev } = best[id]
    legs.unshift({ pts: rev ? [...via!.pts].reverse() : via!.pts, lane: via!.oneWay ? 0 : 1.9 })
  }

  const out: P[] = [from]
  legs.forEach((leg, li) => {
    const total = lengthOf(leg.pts)
    const first = li === 0, last = li === legs.length - 1
    const trim = Math.min(5.5, total * 0.3)
    const lo = first ? Math.min(6, total * 0.5) : trim, hi = total - (last ? 0 : trim)
    const steps = Math.max(1, Math.round((hi - lo) / 5))
    for (let i = 0; i <= steps; i++) {
      const s = lo + ((hi - lo) * i) / steps
      let acc = 0, k = 0
      while (k < leg.pts.length - 2 && acc + dist(leg.pts[k], leg.pts[k + 1]) < s) { acc += dist(leg.pts[k], leg.pts[k + 1]); k++ }
      const a = leg.pts[k], b = leg.pts[k + 1], l = dist(a, b) || 1, t = (s - acc) / l
      const dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l
      out.push([a[0] + dx * l * t + dz * leg.lane, a[1] + dz * l * t - dx * leg.lane])
    }
  })
  const kept = out.filter((p, i) => i === 0 || i === out.length - 1 || dist(p, out[i - 1]) > 1.6)
  return kept.map(([x, z]) => new THREE.Vector3(x, 0, z))
}

export const onRoad = (x: number, z: number) => roadDist(x, z) < HALF + 0.3

/* ---------- meshes ---------- */

function ribbon(pts: P[], half: number, y: number, closed = false) {
  const pos: number[] = [], idx: number[] = []
  const n = pts.length
  for (let i = 0; i < n; i++) {
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
    const l = dist(a, b) || 1
    const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l
    pos.push(pts[i][0] + nx * half, y, pts[i][1] + nz * half, pts[i][0] - nx * half, y, pts[i][1] - nz * half)
  }
  const m = closed ? n : n - 1
  for (let i = 0; i < m; i++) {
    const a = i * 2, b = ((i + 1) % n) * 2
    idx.push(a, a + 1, b, b, a + 1, b + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  // Flat ground: every normal points up.
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setIndex(idx)
  return g
}

const loop: P[] = [...quarterNE.slice(0, -1), ...quarterSE.slice(0, -1), ...quarterSW.slice(0, -1), ...quarterNW.slice(0, -1)]
const circle = (radius: number, n = 72): P[] => arc(0, 0, radius, 0, Math.PI * 2, n).slice(0, -1)
const SPOKES: P[][] = [[[0, -ROUND], [0, -hz]], [[0, ROUND], [0, hz]], [[ROUND, 0], [hx, 0]], [[-ROUND, 0], [-hx, 0]]]

function along(pts: P[], step: number, off: number, fn: (x: number, z: number, angle: number) => void) {
  let carry = step / 2
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1]
    const l = dist(pts[i], pts[i + 1])
    if (l < 1e-4) continue
    const dx = (bx - ax) / l, dz = (bz - az) / l
    for (; carry < l; carry += step) fn(ax + dx * carry + dz * off, az + dz * carry - dx * off, Math.atan2(dx, dz))
    carry -= l
  }
}

/** Visit points beside every road, for lamps and trees. */
export function alongRoads(step: number, off: number, fn: (x: number, z: number, angle: number) => void) {
  for (const side of [1, -1]) {
    along([...loop, loop[0]], step, side * off, fn)
    SPOKES.forEach((s) => along(s, step, side * off, fn))
  }
}

const ASPHALT = `
  float g = n3( vec3( vW.x, 0., vW.z ) * .35 ) * .6 + n3( vec3( vW.x, 2., vW.z ) * 2.2 ) * .4, f = n3( vec3( vW.x * 26., 0., vW.z * 26. ) );
  c *= .92 + g * .18; c *= 1. + ( f - .5 ) * .22 * near;`
// Paving slabs, each a shade of its own.
const SLABS = `
  vec2 q = vW.xz / 1.15; q.x += .5 * mod( floor( q.y ), 2. ); vec2 i = floor( q ), f = fract( q );
  float line = max( smoothstep( .05, .02, f.x ), smoothstep( .05, .02, f.y ) );
  c *= 1. + ( h31( vec3( i, 1. ) ) - .5 ) * .1; c *= 1. - line * .16 * ( .25 + .75 * near );`

export function buildRoads() {
  const group = new THREE.Group()
  const flat = (geo: THREE.BufferGeometry, color: string) => {
    const road = color === C.road
    const m = new THREE.Mesh(geo, dress(new THREE.MeshLambertMaterial({ color }), road ? 'road' : 'pave', road ? ASPHALT : SLABS, 0, 0.25))
    m.renderOrder = 1
    m.receiveShadow = true
    group.add(m)
  }
  for (const [half, y, color] of [[HALF + PAVE, 0.03, '#d9d6de'], [HALF, 0.07, C.road]] as const) {
    flat(ribbon(loop, half, y, true), color)
    flat(ribbon(circle(ROUND), half, y, true), color)
    SPOKES.forEach((s) => flat(ribbon(s, half, y), color))
  }

  flat(ribbon([[BAY.x - 7, 41.4], [BAY.x + 7, 41.4]], 2.4, 0.066), C.road)

  // Striped kerbs, left out wherever another road crosses.
  const kerbs: [number, number, number][] = []
  const place = (x: number, z: number, a: number) => { if (roadDist(x, z) > HALF - 0.05 && !(Math.abs(x - BAY.x) < 6.6 && Math.abs(z - 40) < 0.6)) kerbs.push([x, z, a]) }
  const closedLoop = [...loop, loop[0]]
  for (const side of [1, -1]) {
    along(closedLoop, 1.2, side * HALF, place)
    SPOKES.forEach((s) => along(s, 1.2, side * HALF, place))
    const c = circle(ROUND + side * HALF)
    along([...c, c[0]], 1.2, 0, place)
  }
  const kerb = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.26, 1.18), dress(new THREE.MeshLambertMaterial(), 'kerb', '', 0.3, 0.6), kerbs.length)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1)
  const a = new THREE.Color(C.turmeric), b = new THREE.Color(C.indigo)
  kerbs.forEach(([x, z, ang], i) => {
    kerb.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0.15, z), q.setFromAxisAngle(up, ang), one))
    kerb.setColorAt(i, i % 2 ? a : b)
  })
  kerb.receiveShadow = true
  group.add(kerb)

  // Lane dashes and zebra crossings.
  const paint: [number, number, number, number, number][] = []
  const dash = (x: number, z: number, ang: number) => {
    const nearJunction = Object.values(NODES).some((n) => Math.hypot(n[0] - x, n[1] - z) < 7.5)
    if (!nearJunction) paint.push([x, z, ang, 0.18, 2.2])
  }
  along(closedLoop, 5, 0, dash)
  SPOKES.forEach((s) => along(s, 5, 0, dash))
  for (const [dx, dz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) {
    for (let i = -3; i <= 3; i++) {
      const d = ROUND + HALF + 3
      paint.push([dx * d + dz * i * 1.05, dz * d + dx * i * 1.05, Math.atan2(dx, dz), 0.55, 2.4])
    }
  }
  const pg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const pm = new THREE.InstancedMesh(pg, dress(new THREE.MeshLambertMaterial({ color: C.white }), 'lines', '', 0, 0.5), paint.length)
  paint.forEach(([x, z, ang, w, l], i) =>
    pm.setMatrixAt(i, m4.compose(new THREE.Vector3(x, 0.09, z), q.setFromAxisAngle(up, ang), new THREE.Vector3(w, 1, l))))
  pm.receiveShadow = true
  group.add(pm)
  return group
}

/** A painted ring on the road at each stop. */
export function buildStopRings(colors: Record<string, string>) {
  const group = new THREE.Group()
  for (const [id, s] of Object.entries(SPOTS)) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(3.1, 3.55, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: colors[id], roughness: 0.6, emissive: colors[id], emissiveIntensity: 0.35 }),
    )
    ring.position.set(s.stop[0], 0.1, s.stop[1])
    group.add(ring)
  }
  return group
}
