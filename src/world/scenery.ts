// Sights along the way: the lake, the temple tower, a bus at its stop, clouds and parakeets.
import * as THREE from 'three'
import type { Box, Circle, Tick } from './city'
import { coconutCart, cow, dog, doll, flowerStall } from './figures'
import { BAY, GOPURAM, LAKE } from './layout'
import { C, dress, Kit, rng, uniforms } from './kit'
import { signAt } from './signs'

const KN = '"Anek Kn"'

/* ---------- lake ---------- */

export function buildLake(group: THREE.Group, ticks: Tick[]) {
  const g = new THREE.Group()
  g.position.set(LAKE.x, 0, LAKE.z)
  group.add(g)
  const disc = new THREE.CircleGeometry(1, 80).rotateX(-Math.PI / 2)
  const ring = (rx: number, rz: number, y: number, color: string) => {
    const m = new THREE.Mesh(disc, dress(new THREE.MeshLambertMaterial({ color }), 'sand', 'c *= 1. + ( n3( vW * 3. ) - .5 ) * .16;', 0, 0.25))
    m.scale.set(rx, 1, rz); m.position.y = y; m.receiveShadow = true
    g.add(m)
  }
  ring(LAKE.rx + 2.4, LAKE.rz + 2.4, 0.03, C.grassDark)
  ring(LAKE.rx + 1.5, LAKE.rz + 1.5, 0.045, C.wood)
  const water = new THREE.Mesh(disc, new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uNight: uniforms.night, uSky: uniforms.rim },
    vertexShader: 'varying vec2 p; varying vec3 w; void main(){ p=position.xz; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader: `varying vec2 p; varying vec3 w; uniform float uT,uNight; uniform vec3 uSky;
      void main(){ float r=length(p);
        vec3 deep=mix(vec3(.06,.42,.58),vec3(.03,.09,.24),uNight), shal=mix(vec3(.38,.78,.80),vec3(.08,.22,.42),uNight);
        vec3 c=pow(mix(deep,shal,smoothstep(.5,1.,r)),vec3(2.2));
        // Two sets of ripples, and the sky on the far side of the water.
        float a=sin(w.x*1.1+w.z*.55+uT*.9)+sin(w.x*-.6+w.z*1.4-uT*.7)+sin(r*34.-uT*1.4)*.7;
        vec3 v=normalize(cameraPosition-w); vec3 n=normalize(vec3(cos(w.x*1.7+uT)*.07,1.,sin(w.z*1.5-uT*.8)*.07));
        float f=pow(1.-max(dot(v,n),0.),3.);
        c=mix(c,uSky*1.25,clamp(f*.85,0.,.8));
        c+=smoothstep(1.75,2.5,a)*mix(.3,.1,uNight);
        c=mix(c,vec3(.95),smoothstep(.965,.99,r+sin(atan(p.y,p.x)*26.+uT)*.004)*.6);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  water.scale.set(LAKE.rx, 1, LAKE.rz); water.position.y = 0.1
  g.add(water)

  const k = new Kit()
  // Ghat steps down to the water, with flag posts
  for (let i = 0; i < 4; i++) k.box(0.9, 0.5 - i * 0.12, 12, i % 2 ? C.stone : '#e2dccf', -LAKE.rx - 1.6 + i * 0.85, 0, 0, { r: 0.05 })
  for (const z of [-6.4, 6.4]) {
    k.turned([[0.5, 0, C.stone], [0.5, 0.2], [0.34, 0.3], [0.34, 0.3, C.kumkum], [0.32, 1.2], [0.32, 1.2, C.turmeric], [0.44, 1.3], [0.44, 1.45], [0.2, 1.7], [0, 1.9]], -LAKE.rx - 0.6, 0, z, { seg: 24 })
  }
  doll(k, -LAKE.rx - 0.8, -3, C.kumkum, C.turmeric, 0.4, 1, 'woman', 1.4); doll(k, -LAKE.rx - 0.8, -2, C.teal, C.white, 0.4, 0.75, 'girl', 1.7)
  // A pillared mantapa on an island
  k.turned([[3.6, -0.2, C.wood], [3.5, 0.3], [3.2, 0.45], [3.2, 0.45, C.stone], [3, 0.55], [2.6, 0.75], [2.6, 0.9], [0, 0.9]], 5, 0, -5, { seg: 40 })
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    k.turned([[0.3, 0, '#e8dcc6'], [0.3, 0.16], [0.18, 0.28], [0.22, 0.6], [0.15, 0.9], [0.15, 1.8], [0.22, 2.0], [0.34, 2.2], [0.34, 2.35]], 5 + Math.cos(a) * 2.1, 0.9, -5 + Math.sin(a) * 2.1, { seg: 16, smooth: 2 })
  }
  k.turned([[2.7, 0, '#e8dcc6'], [2.8, 0.2], [2.5, 0.4], [2.5, 0.4, C.kumkum], [2.4, 0.5], [2.4, 0.5, C.turmeric], [2.3, 0.9], [1.7, 1.6], [0.9, 2.1], [0.9, 2.1, C.parrot], [0.6, 2.2], [0.6, 2.2, C.brass], [0.2, 2.4], [0.3, 2.7], [0.1, 3.0], [0, 3.3]], 5, 3.25, -5, { seg: 40, smooth: 2 })
  // Lotus pads and reeds
  const rand = rng(40)
  for (let i = 0; i < 22; i++) {
    const a = rand() * 6.28, r = 0.62 + rand() * 0.28, x = Math.cos(a) * LAKE.rx * r, z = Math.sin(a) * LAKE.rz * r, s = 0.5 + rand() * 0.5
    k.geo(new THREE.CircleGeometry(s, 22, 0.25, Math.PI * 2 - 0.5).rotateX(-Math.PI / 2), i % 2 ? '#3a9a58' : '#57b35c', x, 0.13, z, { ry: rand() * 6 })
    if (i % 2 === 0) {
      for (let j = 0; j < 8; j++) { const b = (j / 8) * 6.28; k.ball(0.15, C.pink, x + Math.cos(b) * 0.16, 0.26, z + Math.sin(b) * 0.16, { s: [0.5, 1.3, 0.8], ry: -b, rz: -0.6, seg: 8, top: C.rose }) }
      k.ball(0.09, C.turmeric, x, 0.3, z, { seg: 8 })
    }
  }
  for (let i = 0; i < 60; i++) { const a = rand() * 6.28; if (Math.cos(a) < -0.75) continue; k.cyl(0.02, 0.05, 0.9 + rand() * 0.6, '#5f9a4c', Math.cos(a) * (LAKE.rx + 0.4 + rand()), 0, Math.sin(a) * (LAKE.rz + 0.4 + rand()), { seg: 5, rz: rand() * 0.3 - 0.15 }); }
  g.add(k.build(false))

  // Coracles, a swan boat and ducks
  const float = (make: (b: Kit) => void, rx: number, rz: number, cx: number, cz: number, speed: number, phase: number, y = 0.06) => {
    const b = new Kit(); make(b)
    const o = b.build(false); g.add(o)
    ticks.push((t, _d, still) => {
      const a = (still ? 0 : t * speed) + phase
      o.position.set(cx + Math.cos(a) * rx, y + (still ? 0 : Math.sin(t * 1.6 + phase) * 0.04), cz + Math.sin(a) * rz)
      o.rotation.y = -a - (speed < 0 ? Math.PI : 0)
      o.rotation.z = still ? 0 : Math.sin(t * 1.3 + phase) * 0.04
    })
  }
  const coracle = (dressC: string) => (b: Kit) => {
    b.turned([[0, 0, C.woodDark], [1.1, 0.06], [1.6, 0.42], [1.6, 0.42, C.kumkum], [1.72, 0.66], [1.72, 0.66, C.turmeric], [1.74, 0.76], [1.58, 0.74], [1.4, 0.4], [0, 0.26]], 0, 0, 0, { seg: 34, smooth: 2 })
    doll(b, 0, 0, dressC, C.indigo, 0.3, 0.95, 'peta', 0)
    b.tube([[0.4, 1.3, 0.3], [1.4, 0.7, 0.7], [2.1, 0.1, 1]], 0.04, C.bark); b.ball(0.2, C.wood, 2.2, 0.08, 1.05, { s: [1.4, 0.3, 0.8], seg: 12 })
  }
  float(coracle(C.turmeric), 8, 12, 0, 0, 0.09, 1)
  float(coracle(C.teal), 4.5, 7, -5, 6, -0.07, 4)
  float((b) => {
    b.loft([[-1.5, 0.1, 0.5, 0.8], [-1.1, 0.75, 0.1, 0.9], [0, 0.9, 0.0, 0.8], [0.9, 0.7, 0.06, 0.8], [1.4, 0.2, 0.3, 0.9]].map(([x, w, a, c]) => Array.from({ length: 22 }, (_, i) => { const q = (i / 22) * 6.283; return [Math.sin(q) * w, (a + c) / 2 + Math.cos(q) * (c - a) / 2, x] as [number, number, number] })), C.white)
    b.tube([[0, 0.7, 1.1], [0, 1.3, 1.5], [0, 2.0, 1.25], [0, 2.3, 1.45]], 0.2, C.white, { steps: 24, sides: 12 })
    b.ball(0.28, C.white, 0, 2.36, 1.56); b.turned([[0.12, 0, C.orange], [0.08, 0.2], [0, 0.4]], 0, 2.32, 1.74, { rx: Math.PI / 2, seg: 12 })
    for (const s of [-1, 1]) { b.ball(0.05, C.ink, s * 0.2, 2.44, 1.72, { seg: 8 }); b.ball(0.7, C.rose, s * 0.86, 0.86, -0.3, { s: [0.2, 0.7, 1.3], rx: -0.2 }) }
    doll(b, 0, -0.2, C.pinkDeep, C.white, 0.3, 0.8, 'girl', 0)
  }, 9, 13, 1, 1, 0.06, 3)
  for (let i = 0; i < 4; i++) float((b) => {
    b.ball(0.3, i ? '#f3e4c4' : '#8f6b45', 0, 0.16, 0, { s: [0.8, 0.7, 1.3] }); b.ball(0.15, i ? '#f3e4c4' : '#1f6b4a', 0, 0.48, 0.28); b.ball(0.08, C.orange, 0, 0.45, 0.44, { s: [1, 0.4, 1.4], seg: 8 }); b.turned([[0.12, 0, i ? '#f3e4c4' : '#8f6b45'], [0.06, 0.25], [0, 0.3]], 0, 0.2, -0.3, { rx: -1, seg: 10 })
  }, 6, 8, -4, -8, 0.12, i * 0.28, 0.04)
  ticks.push((t, _d, still) => { water.material.uniforms.uT.value = still ? 0 : t })
}

/* ---------- temple tower ---------- */

export function buildGopuram(group: THREE.Group, boxes: Box[]) {
  const k = new Kit(), { x, z } = GOPURAM
  const cols = [C.teal, C.pinkDeep, C.turmeric, C.parrot, C.orange, C.blue, C.kumkum]
  k.at(x, 0, z, 0, () => {
    k.box(11, 0.5, 8.4, C.stone, 0, 0, 0, { r: 0.1 })
    k.box(9.4, 4, 6.8, '#e3cda8', 0, 0.4, 0, { r: 0.1 })
    for (const i of [0, 1, 3, 4]) for (const s of [-1, 1]) k.turned([[0.4, 0, '#d9bd90'], [0.4, 0.3], [0.26, 0.5], [0.26, 3], [0.44, 3.4], [0.44, 3.6]], -4 + i * 2, 0.5, s * 3.5, { seg: 14 })
    k.box(2.6, 3.2, 7.4, '#6b3d22', 0, 0.4, 0, { r: 0.1 }); k.box(2, 2.8, 7.5, C.ink, 0, 0.4, 0, { r: 0.06 })
    k.beads([[-1.2, 3.5, 3.85], [-0.5, 3.1, 3.9], [0, 3.35, 3.9], [0.5, 3.1, 3.9], [1.2, 3.5, 3.85]], 0.12, [C.orange, C.turmeric], 21)
    k.box(10.2, 0.4, 7.6, C.kumkum, 0, 4.3, 0, { r: 0.1 })
    let y = 4.7
    for (let t = 0; t < 7; t++) {
      const u = t / 7, w = 9 * (1 - u * 0.56), d = 6.4 * (1 - u * 0.5), h = 1.75 - t * 0.09, c = cols[t % cols.length]
      k.box(w, h, d, '#ecd9b6', 0, y, 0, { r: 0.08 })
      k.box(w + 0.5, 0.24, d + 0.5, c, 0, y + h - 0.12, 0, { r: 0.06 })
      const n = Math.max(3, Math.round(w / 1.05))
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const px = -w / 2 + 0.5 + (i * (w - 1)) / (n - 1), mid = Math.abs(px) < 0.6
        if (mid) continue
        // Peg figures in rows, like the stucco on a real tower.
        k.turned([[0.2, 0, cols[(i + t) % 7]], [0.22, 0.2], [0.13, 0.6], [0.13, 0.6, C.skin], [0.17, 0.72], [0.12, 0.88], [0.12, 0.88, C.brass], [0.08, 1.0], [0, 1.1]], px, y + 0.06, s * (d / 2 + 0.16), { seg: 9 })
      }
      const m = Math.max(2, Math.round(d / 1.2))
      for (let i = 0; i < m; i++) for (const s of [-1, 1]) k.turned([[0.2, 0, cols[(i + t + 3) % 7]], [0.22, 0.2], [0.13, 0.6], [0.13, 0.6, C.skin], [0.17, 0.72], [0.12, 0.88], [0.12, 0.88, C.brass], [0.08, 1.0], [0, 1.1]], s * (w / 2 + 0.16), y + 0.06, -d / 2 + 0.6 + (i * (d - 1.2)) / Math.max(1, m - 1), { seg: 9 })
      for (const s of [-1, 1]) { k.box(1.1, h * 0.72, 0.3, c, 0, y + 0.1, s * (d / 2), { r: 0.04 }); k.box(0.7, h * 0.55, 0.34, '#ffdf94', 0, y + 0.14, s * (d / 2), { r: 0.03, glow: true }) }
      y += h
    }
    // Barrel roof and brass kalashas
    k.geo(new THREE.CylinderGeometry(1.5, 1.5, 4.2, 24, 1, false, 0, Math.PI * 2), C.teal, 0, y + 0.5, 0, { rz: Math.PI / 2, s: [1, 1, 0.9] })
    for (const s of [-1, 1]) { k.torus(1.5, 0.16, C.turmeric, s * 2.1, y + 0.5, 0, { ry: Math.PI / 2, seg: 24 }); k.cyl(1.1, 1.1, 0.2, C.kumkum, s * 2.1, y + 0.4, 0, { rz: Math.PI / 2, seg: 20 }) }
    for (let i = -2; i <= 2; i++) k.turned([[0.12, 0, C.brass], [0.3, 0.16], [0.3, 0.36], [0.12, 0.5], [0.16, 0.66], [0.06, 0.8], [0, 1.15]], i * 0.82, y + 1.82, 0, { seg: 16, smooth: 2, metal: true })
    flowerStall(k, 4.2, 5.2, 0.1)
    doll(k, 2.2, 5.6, C.violet, C.turmeric, 0, 1, 'woman', 1.4)
  })
  group.add(k.build(false))
  boxes.push({ x, z, hw: 5.2, hd: 4.2 })
}

/* ---------- bus ---------- */

export function buildBus(group: THREE.Group, boxes: Box[]) {
  const g = new THREE.Group(), k = new Kit()
  const blue = '#1f6fb8'
  g.position.set(BAY.x, 0, BAY.z); g.rotation.y = -Math.PI / 2
  // Facing local +z: the long body runs along z.
  k.box(2.7, 2.5, 8.6, blue, 0, 0.5, 0, { r: 0.35 })
  k.box(2.76, 0.5, 8.4, C.white, 0, 1.2, 0, { r: 0.1 }); k.box(2.5, 0.16, 8, C.white, 0, 2.94, 0, { r: 0.06 })
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) { k.box(0.1, 0.95, 1.05, C.ink, s * 1.34, 1.8, -3.2 + i * 1.2, { r: 0.06 }); k.box(0.12, 0.78, 0.88, '#bfe0f2', s * 1.34, 1.89, -3.2 + i * 1.2, { r: 0.04, glow: true }) }
    k.box(0.06, 0.12, 8.2, C.turmeric, s * 1.37, 0.95, 0, { r: 0.01 })
    for (const z of [-2.7, 2.6]) { k.cyl(0.5, 0.5, 0.36, '#20242f', s * 1.16, 0.5 - 0.18, z, { rz: Math.PI / 2, seg: 26 }); k.cyl(0.26, 0.26, 0.4, C.steel, s * 1.16, 0.5 - 0.2, z, { rz: Math.PI / 2, seg: 18, metal: true }) }
    k.ball(0.17, '#fff5cf', s * 0.95, 0.85, 4.28, { s: [1, 1, 0.4], glow: true }); k.ball(0.13, C.kumkum, s * 1.0, 0.95, -4.3, { s: [1, 1, 0.4] })
    k.tube([[s * 1.2, 2.5, 4.2], [s * 1.55, 2.4, 4.6], [s * 1.55, 2.1, 4.6]], 0.03, C.ink); k.box(0.1, 0.5, 0.24, C.ink, s * 1.55, 1.7, 4.6, { r: 0.04 })
  }
  k.box(2.3, 1.0, 0.1, C.ink, 0, 1.5, 4.28, { r: 0.08 }); k.box(2.1, 0.84, 0.14, '#bfe0f2', 0, 1.58, 4.28, { r: 0.05, glow: true })
  k.box(2.2, 0.45, 0.16, C.ink, 0, 2.5, 4.26, { r: 0.06 }); k.box(2.5, 0.26, 0.2, '#20242f', 0, 0.5, 4.3, { r: 0.08 })
  g.add(k.build())
  signAt(g, '335E Majestic', 2, 0.36, [0, 2.73, 4.35], { bg: null, fg: '#ffb74a', px: 140 })
  signAt(g, 'ಬೆಂಗಳೂರು', 2.4, 0.4, [1.39, 1.45, -0.2], { ry: Math.PI / 2, bg: null, fg: blue, font: KN, px: 120, weight: 700 })
  signAt(g, 'ಬೆಂಗಳೂರು', 2.4, 0.4, [-1.39, 1.45, -0.2], { ry: -Math.PI / 2, bg: null, fg: blue, font: KN, px: 120, weight: 700 })
  group.add(g)
  boxes.push({ x: BAY.x, z: BAY.z, hw: 4.5, hd: 1.5 })

  const s = new Kit()
  s.at(BAY.x, 0, BAY.z + 3.4, Math.PI, () => {
    s.box(7, 0.2, 2, C.stone, 0, 0, 0, { r: 0.06 })
    for (const x of [-3, 0, 3]) s.cyl(0.08, 0.08, 2.7, C.indigo, x, 0.1, -0.7)
    s.box(7.2, 0.16, 2.4, C.kumkum, 0, 2.8, 0, { r: 0.06, rx: -0.08 }); s.box(7.2, 0.3, 0.14, C.turmeric, 0, 2.66, 1.14, { r: 0.04 })
    s.box(5, 0.12, 0.6, C.woodDark, 0, 0.6, -0.4, { r: 0.04 }); for (const x of [-2, 2]) s.box(0.2, 0.5, 0.5, C.grey, x, 0.12, -0.4, { r: 0.03 })
    doll(s, -1.6, 0.4, C.orange, C.white, 0.2, 1, 'student', 0.2); doll(s, 1.2, 0.5, C.parrot, C.turmeric, 0.2, 1, 'peta', -0.2)
  })
  group.add(s.build())
  boxes.push({ x: BAY.x, z: BAY.z + 3.6, hw: 3.6, hd: 1 })
}

/* ---------- street life ---------- */

export function buildStreetLife(group: THREE.Group, circles: Circle[]) {
  const k = new Kit()
  coconutCart(k, -18.4, 11.4, 0.55); circles.push({ x: -18.4, z: 11.4, r: 1.5 })
  doll(k, -16, 12.4, C.parrot, C.white, 0, 1, 'peta', 0.3); circles.push({ x: -16, z: 12.4, r: 0.5 })
  dog(k, -15, 13.6, 0.7); circles.push({ x: -15, z: 13.6, r: 0.4 })
  cow(k, 21, 8.6, 2.6); circles.push({ x: 21, z: 8.6, r: 1.5 })
  dog(k, 38.5, 43.4, 2.6, '#e9d6b4'); circles.push({ x: 38.5, z: 43.4, r: 0.4 })
  flowerStall(k, -40, -42.8, 0); circles.push({ x: -40, z: -42.8, r: 1.4 })
  cow(k, -53.8, -3, 1.1); circles.push({ x: -53.8, z: -3, r: 1.5 })
  group.add(k.build())
}

/* ---------- sky ---------- */

export function buildSkyLife(group: THREE.Group, ticks: Tick[]) {
  const k = new Kit()
  ;([[0, 0, 0, 4.2], [4, -0.6, 0.6, 3.2], [-4.2, -0.5, -0.4, 3.3], [1.8, 1.4, -0.8, 3], [-1.8, 1, 1, 2.8], [7, -1.2, 0, 2], [-7, -1.1, 0.5, 2.1]] as const).forEach(([x, y, z, r], i) =>
    k.clump(r, '#e6ebf6', '#ffffff', x, y, z, { detail: 3, seed: i * 1.9, amp: 0.06, s: [1, 0.7, 0.9] }))
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.7, emissive: '#ffffff', emissiveIntensity: 0.12 })
  const N = 12
  const mesh = new THREE.InstancedMesh(k.merged(), mat, N)
  mesh.frustumCulled = false
  group.add(mesh)
  const rand = rng(8), m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0)
  const cs = Array.from({ length: N }, (_, i) => ({ x: (rand() * 2 - 1) * 150, y: 34 + rand() * 20, z: (i % 2 ? -1 : 1) * (70 + rand() * 80), s: 0.75 + rand() * 0.9, a: rand() * 6 }))
  let placed = false
  ticks.push((t, _d, still) => {
    if (still && placed) return
    placed = true
    cs.forEach((c, i) => {
      const x = ((c.x + (still ? 0 : t * 0.7) + 170) % 340) - 170
      mesh.setMatrixAt(i, m4.compose(p.set(x, c.y, c.z), q.setFromAxisAngle(up, c.a), s.setScalar(c.s)))
    })
    mesh.instanceMatrix.needsUpdate = true
  })

  // Parakeets
  const flock = Array.from({ length: 7 }, (_, i) => {
    const b = new Kit()
    b.ball(0.22, C.leaf, 0, 0, 0, { s: [0.8, 0.8, 1.8], seg: 12 }); b.ball(0.16, C.lime, 0, 0.1, 0.42, { seg: 12 }); b.ball(0.07, C.kumkum, 0, 0.06, 0.58, { seg: 8 }); b.geo(new THREE.ConeGeometry(0.1, 0.8, 6), C.parrot, 0, 0, -0.7, { rx: -Math.PI / 2, s: [1, 1, 0.4] })
    const body = b.build(false)
    const wing = (side: number) => {
      const w = new Kit(); w.ball(0.5, C.leaf, side * 0.5, 0, 0, { s: [1, 0.08, 0.46], seg: 12 })
      const o = w.build(false); body.add(o); return o
    }
    group.add(body)
    return { body, l: wing(-1), r: wing(1), i }
  })
  ticks.push((t, _d, still) => {
    const T = still ? 4 : t
    for (const { body, l, r, i } of flock) {
      const a = T * 0.16 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.05, R = 34 + Math.ceil(i / 2) * 1.6
      body.position.set(Math.cos(a) * R, 15 + Math.sin(T * 0.5 + i) * 0.8, Math.sin(a) * R * 0.8)
      body.rotation.y = -a
      const f = Math.sin(T * 11 + i * 1.3) * 0.6
      l.rotation.z = -f; r.rotation.z = f
    }
  })
}
