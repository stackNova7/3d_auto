// A small toy-maker's kit. Every shape is added to a batch with its own colour,
// then the whole batch becomes one mesh, so a full city costs a handful of draw calls.
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/** Channapatna lacquer colours. */
export const C = {
  indigo: '#1b2a57',
  ink: '#0f1836',
  turmeric: '#f5b82e',
  kumkum: '#d23a2e',
  parrot: '#1f8a5b',
  leaf: '#4fae57',
  lime: '#93c83e',
  wood: '#e3b982',
  woodDark: '#b97f4a',
  bark: '#8a5a38',
  pink: '#ef7fae',
  pinkDeep: '#d9508c',
  rose: '#f7b3cb',
  blue: '#2b6fc2',
  sky: '#8fcbe6',
  teal: '#1f9bb0',
  violet: '#8a4fbf',
  orange: '#e8762c',
  white: '#fbfcfe',
  stone: '#cfd3e2',
  grey: '#9aa2bb',
  steel: '#d3d9e6',
  brass: '#e2ac45',
  grass: '#86b56c',
  grassDark: '#73a45a',
  road: '#4a5479',
  soil: '#c9825a',
  glass: '#a8d8ea',
  skin: '#c98a5a',
} as const

export const uniforms = { night: { value: 0 }, rim: { value: new THREE.Color('#ffffff') }, amb: { value: 0.5 }, lampAt: { value: new THREE.Vector3() }, lampTo: { value: new THREE.Vector3(0, 0, 1) } }

/* ---------- finishes ---------- */

// Grain comes from one small tiling texture: cheap, and its mipmaps fade it out with distance.
const grain = (() => {
  const cells = 64, size = 256, rand = rng(1234)
  const grid = Float32Array.from({ length: cells * cells }, () => rand())
  const px = new Uint8Array(size * size)
  const ease = (t: number) => t * t * (3 - 2 * t)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = (x / size) * cells, v = (y / size) * cells, i = Math.floor(u), j = Math.floor(v), a = ease(u - i), b = ease(v - j)
    const g = (p: number, q: number) => grid[((q + cells) % cells) * cells + ((p + cells) % cells)]
    px[y * size + x] = 255 * lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b)
  }
  const t = new THREE.DataTexture(px, size, size, THREE.RedFormat)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter
  t.generateMipmaps = true; t.needsUpdate = true
  return t
})()

const NOISE = `
  uniform sampler2D uNz;
  float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 p){ return texture2D( uNz, ( p.xz + p.y * vec2( .71, .37 ) ) / 64. ).r; }`
const WHERE = `#include <project_vertex>
  vec4 wp4 = vec4( transformed, 1. );
  #ifdef USE_INSTANCING
    wp4 = instanceMatrix * wp4;
  #endif
  vL = transformed; vW = ( modelMatrix * wp4 ).xyz;`

/** Patch a material with shader code that can read vW (world), vL (local), n3() and near (0 far, 1 close). */
export function dress<M extends THREE.MeshStandardMaterial | THREE.MeshLambertMaterial>(m: M, key: string, color: string, rim = 0, amb = 0) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uAmb = uniforms.amb; s.uniforms.uLampAt = uniforms.lampAt; s.uniforms.uLampTo = uniforms.lampTo
    s.uniforms.uRim = uniforms.rim
    s.uniforms.uNight = uniforms.night
    s.uniforms.uNz = { value: grain }
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vL;')
      .replace('#include <project_vertex>', WHERE)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vL; uniform vec3 uRim, uLampAt, uLampTo; uniform float uNight, uAmb; float dGloss = 0.;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n{ float near = 1. - smoothstep( 16., 52., length( vViewPosition ) ); vec3 c = diffuseColor.rgb; ${color} diffuseColor.rgb = c; }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor + dGloss, .05, 1. );')
      .replace('#include <opaque_fragment>', `{ float e = 1. - saturate( dot( normal, normalize( vViewPosition ) ) ); outgoingLight += uRim * ( .25 + diffuseColor.rgb ) * e * e * e * ${rim.toFixed(2)}; outgoingLight += diffuseColor.rgb * uAmb * ${amb.toFixed(2)};
        // The auto's headlamp, worked out here because a real spotlight would cost every pixel, all day.
        if ( uNight > .02 ) { vec3 l = vW - uLampAt; float d = length( l ); outgoingLight += diffuseColor.rgb * vec3( 1., .82, .48 ) * smoothstep( .8, .97, dot( l / d, uLampTo ) ) * saturate( 1. - d / 30. ) * uNight * 5. / ( 1. + d * .2 ); } }\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => key
  return m
}

// Turned on a lathe: fine rings around the axis, a little wear, and shade where a thing meets the ground.
const LACQUER = `
  float g = n3( vec3( vL.xz * 2.6, vL.y * 34. ) ) * .6 + n3( vec3( vL.x * 9., vL.y * 5., vL.z * 9. ) ) * .4;
  c *= 1. + ( g - .5 ) * .11 * near;
  c *= mix( .74, 1., smoothstep( -.1, 1.3, vW.y ) );
  dGloss = ( g - .5 ) * .24 * near;`

/** Shared lacquer: glossy, vertex coloured. */
export const lacquer = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0, envMapIntensity: 0.6 }), 'lacquer', LACQUER, 0.42)

/** Leaves: matt, so the light on them is soft. */
const leaves = (key: string) => dress(new THREE.MeshLambertMaterial({ vertexColors: true }), key, `
  float g = n3( vW * 2.4 ) * .55 + n3( vW * 8. ) * .45;
  c *= 1. + ( g - .5 ) * .3 * ( .35 + .65 * near );
  c *= mix( .8, 1., smoothstep( -.1, 1.6, vW.y ) );`, 0.5, 0.4)
export const foliage = leaves('foliage')
/** For instanced plants: kept apart so the renderer never swaps programs on one material. */
export const foliageMany = leaves('foliage-many')

/** Car paint: lacquer under a clear coat. */
export const paint = dress(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.14, envMapIntensity: 0.75 }), 'paint', LACQUER.replace('.74', '.82'), 0.3)

/** Brass, steel and chrome. */
export const metal = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.62, envMapIntensity: 1.9 }), 'metal', `
  float g = n3( vec3( vL.xz * 3., vL.y * 12. ) );
  dGloss = ( g - .5 ) * .1 * near;
  c *= mix( .8, 1., smoothstep( -.1, 1., vW.y ) );`, 0.3)

/** Same as lacquer, but it lights up as night falls. */
export const glow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: '#ffffff', emissiveIntensity: 1 })
glow.onBeforeCompile = (s) => {
  s.uniforms.uNight = uniforms.night
  s.fragmentShader = s.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float uNight;')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vColor.rgb * mix(0.12, 1.25, uNight);')
}

/** Nothing to see: only there to cast a shadow, with far fewer faces than the real thing. */
export const shade = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
/** Stand-ins live on this layer, which the camera only sees while shadows are drawn. */
export const SHADE_LAYER = 1

export const glassMat = new THREE.MeshStandardMaterial({
  color: '#d5f0f5', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2,
})

/* ---------- shapes ---------- */

export type V3 = [number, number, number]
export interface Opt {
  ry?: number; rx?: number; rz?: number
  s?: number | V3
  /** Corner radius. */
  r?: number
  seg?: number
  /** Lights up at night. */
  glow?: boolean
  metal?: boolean
  /** Extra points between the points of a turned profile. */
  smooth?: number
  /** Colour at the top, for a painted fade. */
  top?: string
}
export type Profile = [radius: number, y: number, color?: string][]

const tmpC = new THREE.Color(), tmpT = new THREE.Color()

const roundIndex = new Map<number, { index: number[]; first: number[] }>()
/** Rounded box that shares its corners. */
function roundedBox(w: number, h: number, d: number, seg: number, r: number) {
  const raw = new RoundedBoxGeometry(w, h, d, seg, r), n = seg * 2 + 1
  if (!roundIndex.has(n)) {
    const index = Array.from(new THREE.BoxGeometry(1, 1, 1, n, n, n).index!.array), first: number[] = []
    index.forEach((v, j) => { first[v] ??= j })
    roundIndex.set(n, { index, first })
  }
  const { index, first } = roundIndex.get(n)!
  const pick = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
    const out = new Float32Array(first.length * 3)
    first.forEach((j, v) => { out[v * 3] = a.getX(j); out[v * 3 + 1] = a.getY(j); out[v * 3 + 2] = a.getZ(j) })
    return new THREE.BufferAttribute(out, 3)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', pick(raw.attributes.position)); g.setAttribute('normal', pick(raw.attributes.normal))
  g.setIndex(index)
  return g
}

const icos = new Map<number, THREE.BufferGeometry>()
function bead(r: number, detail: number) {
  if (!icos.has(detail)) { const g = new THREE.IcosahedronGeometry(1, detail); g.deleteAttribute('uv'); icos.set(detail, mergeVertices(g, 1e-4)) }
  return icos.get(detail)!.clone().scale(r, r, r)
}

const turns = new MessageChannel(), waiting: (() => void)[] = []
turns.port1.onmessage = () => waiting.shift()?.()
/** Lets the page draw and answer before the next piece of building work. */
export const breathe = () => new Promise<void>((next) => { waiting.push(next); turns.port2.postMessage(0) })

const shapes = new Map<string, THREE.BufferGeometry>()
/** A shape used over and over is only worked out once. */
function once(key: string, make: () => THREE.BufferGeometry) {
  let g = shapes.get(key)
  if (!g) shapes.set(key, g = make())
  return g
}

const tmpN = new THREE.Matrix3()
/** A painted copy of a shape, moved into place. */
function place(geo: THREE.BufferGeometry, m: THREE.Matrix4, color: string, top?: string) {
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, n = P.length
  const pos = new Float32Array(n), nor = new Float32Array(n), col = new Float32Array(n)
  const e = m.elements, k = tmpN.getNormalMatrix(m).elements
  tmpC.set(color)
  let lo = 0, h = 1
  if (top) {
    // Painted darker below, lighter above.
    tmpT.set(top)
    lo = Infinity; let hi = -Infinity
    for (let i = 1; i < n; i += 3) { if (P[i] < lo) lo = P[i]; if (P[i] > hi) hi = P[i] }
    h = hi - lo || 1
  }
  for (let i = 0; i < n; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2], p = N[i], q = N[i + 1], r = N[i + 2]
    pos[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
    const u = k[0] * p + k[3] * q + k[6] * r, v = k[1] * p + k[4] * q + k[7] * r, w = k[2] * p + k[5] * q + k[8] * r, l = Math.sqrt(u * u + v * v + w * w) || 1
    nor[i] = u / l; nor[i + 1] = v / l; nor[i + 2] = w / l
    if (top) {
      const t = (y - lo) / h, f = t * t * (3 - 2 * t)
      col[i] = tmpC.r + (tmpT.r - tmpC.r) * f; col[i + 1] = tmpC.g + (tmpT.g - tmpC.g) * f; col[i + 2] = tmpC.b + (tmpT.b - tmpC.b) * f
    } else { col[i] = tmpC.r; col[i + 1] = tmpC.g; col[i + 2] = tmpC.b }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  if (geo.index) g.setIndex(geo.index)
  else { const ix = new Uint32Array(n / 3); for (let i = 0; i < ix.length; i++) ix[i] = i; g.setIndex(new THREE.BufferAttribute(ix, 1)) }
  return g
}

/** An upright oval ring of points at x, for lofted bodies. e is squareness: 2 round, 8 boxy. */
export function oval(x: number, hw: number, y0: number, y1: number, e = 4, n = 36): V3[] {
  const my = (y0 + y1) / 2, hh = (y1 - y0) / 2
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    return [x, my + hh * Math.sign(s) * Math.abs(s) ** (2 / e), hw * Math.sign(c) * Math.abs(c) ** (2 / e)] as V3
  })
}

const flip = (a: number[]) => {
  const r = [...a]
  for (let i = 0; i < r.length; i += 3) [r[i + 1], r[i + 2]] = [r[i + 2], r[i + 1]]
  return r
}

export class Kit {
  private solid: THREE.BufferGeometry[] = []
  private lit: THREE.BufferGeometry[] = []
  private shiny: THREE.BufferGeometry[] = []
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()]

  /** 0 full detail. 1 for things far off. 2 plain shapes, small ones dropped: enough to cast a shadow. */
  constructor(private level: 0 | 1 | 2 = 0) {}
  private get low() { return this.level === 2 }
  private get mid() { return this.level > 0 }

  private get m() { return this.stack[this.stack.length - 1] }

  /** Draw inside a moved and turned frame. */
  at(x: number, y: number, z: number, ry: number, fn: () => void, s = 1) {
    const m = new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z)
    this.stack.push(this.m.clone().multiply(m))
    fn()
    this.stack.pop()
    return this
  }

  geo(geo: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, o: Opt = {}) {
    const s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')),
      new THREE.Vector3(s[0], s[1], s[2]),
    )
    const g = place(geo, m.premultiply(this.m), color, o.top)
    ;(o.glow ? this.lit : o.metal ? this.shiny : this.solid).push(g)
    return this
  }

  /** Rounded block, centred on x/z, standing on y. */
  box(w: number, h: number, d: number, color: string, x = 0, y = 0, z = 0, o: Opt = {}) {
    if (Math.max(w, h, d) < [0, 0.08, 0.35][this.level]) return this
    const r = Math.min(o.r ?? 0.12, w / 2.01, h / 2.01, d / 2.01)
    const g = this.low || r < (this.mid ? 0.21 : 0.02) ? once(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)) : once(`r${w},${h},${d},${r},${this.mid}`, () => roundedBox(w, h, d, this.mid ? 1 : r > 0.2 ? 3 : r > 0.085 ? 2 : 1, r))
    return this.geo(g, color, x, y + h / 2, z, o)
  }

  /** Cylinder standing on y. */
  cyl(rTop: number, rBottom: number, h: number, color: string, x = 0, y = 0, z = 0, o: Opt = {}) {
    if (Math.max(rTop, rBottom) < [0, 0.02, 0.04][this.level]) return this
    const seg = Math.min(o.seg ?? 20, [99, 12, 8][this.level])
    return this.geo(once(`c${rTop},${rBottom},${h},${seg}`, () => new THREE.CylinderGeometry(rTop, rBottom, h, seg)), color, x, y + h / 2, z, o)
  }

  ball(r: number, color: string, x = 0, y = 0, z = 0, o: Opt = {}) {
    if (r < [0, 0.06, 0.2][this.level]) return this
    const seg = Math.min(o.seg ?? 18, [99, 10, 8][this.level])
    return this.geo(once(`s${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7))), color, x, y, z, o)
  }

  torus(r: number, tube: number, color: string, x = 0, y = 0, z = 0, o: Opt & { arc?: number } = {}) {
    if (tube < [0, 0.03, 0.06][this.level]) return this
    const seg = Math.min(o.seg ?? 28, [99, 18, 12][this.level]), arc = o.arc ?? Math.PI * 2
    return this.geo(once(`t${r},${tube},${seg},${arc},${this.level}`, () => new THREE.TorusGeometry(r, tube, [8, 5, 4][this.level], seg, arc)), color, x, y, z, o)
  }

  /** Lathe-turned piece. A colour on a point starts a new lacquer band there. */
  turned(profile: Profile, x = 0, y = 0, z = 0, o: Opt = {}) {
    if (this.low) {
      if (Math.max(...profile.map((p) => p[0])) < 0.2) return this
      return this.geo(new THREE.LatheGeometry(profile.map(([r, py]) => new THREE.Vector2(Math.max(r, 0.0001), py)), Math.min(o.seg ?? 12, 14)), C.wood, x, y, z, o)
    }
    let color = profile[0][2] ?? C.wood
    let run: THREE.Vector2[] = []
    const flush = () => {
      if (run.length < 2) return
      // Smoothed runs turn a handful of points into one clean curve.
      const pts = o.smooth && run.length > 2 && !this.mid
        ? new THREE.SplineCurve(run).getPoints((run.length - 1) * o.smooth).map((p) => new THREE.Vector2(Math.max(p.x, 0.0001), p.y))
        : run
      this.geo(new THREE.LatheGeometry(pts, this.mid ? Math.min(o.seg ?? 18, 18) : o.seg ?? 26), color, x, y, z, o)
    }
    for (const [r, py, c] of profile) {
      const p = new THREE.Vector2(Math.max(r, 0.0001), py)
      if (!run.length || run[run.length - 1].distanceToSquared(p) > 1e-8) run.push(p)
      if (c && c !== color) { flush(); color = c; run = [p] }
    }
    flush()
    return this
  }

  /** Flat outline in x/y pushed along z, centred on z. */
  extrude(shape: THREE.Shape, depth: number, color: string, x = 0, y = 0, z = 0, o: Opt & { bevel?: number; curve?: number } = {}) {
    const b = this.mid ? 0 : o.bevel ?? 0.05
    const g = new THREE.ExtrudeGeometry(shape, { depth: depth - b * 2, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: Math.min(o.curve ?? 14, [99, 6, 4][this.level]) })
    g.translate(0, 0, -(depth - b * 2) / 2)
    return this.geo(g, color, x, y, z, o)
  }

  /** Skin stretched over rings of points, e.g. a car body. */
  loft(rings: V3[][], color: string, o: Opt & { caps?: boolean } = {}) {
    const n = rings[0].length, pos: number[] = [], idx: number[] = []
    for (const r of rings) for (const p of r) pos.push(...p)
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n; i++) {
      const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n
      idx.push(a, c, b, b, c, d)
    }
    if (o.caps !== false) for (const j of [0, rings.length - 1]) {
      const at = pos.length / 3, mid = [0, 1, 2].map((q) => rings[j].reduce((s, p) => s + p[q], 0) / n)
      for (const p of rings[j]) pos.push(...p)
      pos.push(...mid)
      for (let i = 0; i < n; i++) { const a = at + i, b = at + ((i + 1) % n); if (j) idx.push(a, at + n, b); else idx.push(a, b, at + n) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    // Turn it outside out if the rings ran the other way.
    let vol = 0
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), P = g.attributes.position
    for (let i = 0; i < idx.length; i += 3) vol += a.fromBufferAttribute(P, idx[i]).dot(b.fromBufferAttribute(P, idx[i + 1]).cross(c.fromBufferAttribute(P, idx[i + 2])))
    g.setIndex(vol < 0 ? flip(idx) : idx)
    g.computeVertexNormals()
    return this.geo(g, color, 0, 0, 0, o)
  }

  /** A curved panel with thickness. fn maps u, v in 0..1 to a point. */
  sheet(fn: (u: number, v: number) => V3, nu: number, nv: number, thick: number, outer: string, inner: string = outer, o: Opt = {}) {
    nu = Math.min(nu, [999, 10, 5][this.level]); nv = Math.min(nv, [999, 44, 5][this.level])
    const pts: THREE.Vector3[] = []
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nv; i++) pts.push(new THREE.Vector3(...fn(j / nu, i / nv)))
    const at = (j: number, i: number) => j * (nv + 1) + i
    const idx: number[] = []
    for (let j = 0; j < nu; j++) for (let i = 0; i < nv; i++) idx.push(at(j, i), at(j + 1, i), at(j, i + 1), at(j, i + 1), at(j + 1, i), at(j + 1, i + 1))
    const skin = (P: THREE.Vector3[], index: number[]) => {
      const g = new THREE.BufferGeometry().setFromPoints(P)
      g.setIndex(index)
      g.computeVertexNormals()
      return g
    }
    const mid = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pts.length)
    let out = skin(pts, idx), N = out.attributes.normal, dir = 0
    pts.forEach((p, i) => { dir += (p.x - mid.x) * N.getX(i) + (p.y - mid.y) * N.getY(i) + (p.z - mid.z) * N.getZ(i) })
    const front = dir < 0 ? flip(idx) : idx
    if (dir < 0) { out = skin(pts, front); N = out.attributes.normal }
    const under = pts.map((p, i) => new THREE.Vector3(p.x - N.getX(i) * thick, p.y - N.getY(i) * thick, p.z - N.getZ(i) * thick))
    this.geo(out, outer, 0, 0, 0, o)
    this.geo(skin(under, flip(front)), inner, 0, 0, 0, o)
    const edge: number[] = []
    for (let i = 0; i <= nv; i++) edge.push(at(0, i))
    for (let j = 1; j <= nu; j++) edge.push(at(j, nv))
    for (let i = nv - 1; i >= 0; i--) edge.push(at(nu, i))
    for (let j = nu - 1; j >= 1; j--) edge.push(at(j, 0))
    const ring: THREE.Vector3[] = [], ri: number[] = [], m = edge.length
    for (const e of edge) ring.push(pts[e], under[e])
    for (let i = 0; i < m; i++) { const p = i * 2, q = ((i + 1) % m) * 2; ri.push(p, q, p + 1, p + 1, q, q + 1) }
    this.geo(skin(ring, ri), outer, 0, 0, 0, o)
    return this.geo(skin(ring, flip(ri)), outer, 0, 0, 0, o)
  }

  /** Round bar bent through points. */
  tube(pts: V3[], r: number, color: string, o: Opt & { closed?: boolean; steps?: number; sides?: number } = {}) {
    if (r < [0, 0.025, 0.05][this.level]) return this
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), o.closed ?? false, 'centripetal')
    if (this.mid) return this.geo(new THREE.TubeGeometry(curve, Math.min(o.steps ?? 99, pts.length * 2), r, 4, o.closed ?? false), color, 0, 0, 0, o)
    this.geo(new THREE.TubeGeometry(curve, o.steps ?? pts.length * 6, r, o.sides ?? 8, o.closed ?? false), color, 0, 0, 0, o)
    if (!o.closed) for (const p of [pts[0], pts[pts.length - 1]]) this.geo(once(`e${r}`, () => new THREE.SphereGeometry(r, 8, 6)), color, p[0], p[1], p[2], { metal: o.metal, glow: o.glow })
    return this
  }

  /** Beads along a curve: garlands, fringes, fairy lights. */
  beads(pts: V3[], r: number, colors: string[], n: number, o: Opt = {}) {
    if (this.low) return this
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)))
    const p = new THREE.Vector3()
    for (let i = 0; i < n; i++) {
      curve.getPointAt(n === 1 ? 0.5 : i / (n - 1), p)
      this.geo(once(`i${r},${o.seg === 0 || this.mid}`, () => o.seg === 0 || this.mid ? new THREE.IcosahedronGeometry(r, 0) : bead(r, 1)), colors[i % colors.length], p.x, p.y, p.z, o)
    }
    return this
  }

  /** A lumpy rounded mass: a crown of leaves, a bush, a cloud. */
  clump(r: number, color: string, top: string, x = 0, y = 0, z = 0, o: Opt & { seed?: number; amp?: number; detail?: number } = {}) {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(r, Math.min(o.detail ?? 3, [9, 2, 1][this.level]))
    g.deleteAttribute('normal'); g.deleteAttribute('uv')
    g = mergeVertices(g, 1e-3)
    const p = g.attributes.position, sd = o.seed ?? 0, amp = o.amp ?? 0.13, v = new THREE.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).divideScalar(r)
      const n = Math.sin(v.x * 5.1 + sd) * Math.sin(v.y * 4.7 + sd * 1.7) + Math.sin(v.z * 5.6 + sd * 2.3) * Math.cos(v.x * 4.3 - sd) + 0.6 * Math.sin(v.y * 8.5 + v.z * 7.7 + sd)
      v.multiplyScalar(r * (1 + n * amp))
      p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals()
    return this.geo(g, color, x, y, z, { ...o, top })
  }

  build(shadows = true, mat: THREE.Material = lacquer) {
    const group = new THREE.Group()
    const add = (parts: THREE.BufferGeometry[], material: THREE.Material) => {
      if (!parts.length) return
      const mesh = new THREE.Mesh(mergeGeometries(parts, false)!, material)
      mesh.castShadow = shadows
      mesh.receiveShadow = true
      mesh.matrixAutoUpdate = false
      if (material === shade) mesh.layers.set(SHADE_LAYER)
      group.add(mesh)
    }
    if (mat === shade) add([...this.solid, ...this.lit, ...this.shiny], shade)
    else { add(this.solid, mat); add(this.lit, glow); add(this.shiny, metal) }
    this.solid = []; this.lit = []; this.shiny = []
    return group
  }

  /** One merged geometry, for instancing. */
  merged() {
    const g = mergeGeometries([...this.solid, ...this.lit, ...this.shiny], false)!
    this.solid = []; this.lit = []; this.shiny = []
    return g
  }
}

/* ---------- maths ---------- */

/** Repeatable randomness so the city is the same on every visit. */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export function lerp(a: number, b: number, t: number) { return a + (b - a) * t }
/** Frame-rate independent easing toward a target. */
export const damp = (a: number, b: number, k: number, dt: number) => lerp(a, b, 1 - Math.exp(-k * dt))
export const angleDiff = (a: number, b: number) => {
  let d = (b - a) % (Math.PI * 2)
  if (d > Math.PI) d -= Math.PI * 2
  if (d < -Math.PI) d += Math.PI * 2
  return d
}

export function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = -w / 2, y = -h / 2
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r)
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r)
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y)
  return s
}
