// Runs the toy city: light, driving, self-driving rides and the camera.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { PLACES, type PlaceId } from '../content'
import { drive, meter, useApp } from '../state'
import { engineSpeed, horn, knock, setEngine } from './audio'
import { buildAuto } from './auto'
import { buildCity, type Box, type Circle } from './city'
import { angleDiff, clamp, damp, Kit, lerp, shade, SHADE_LAYER, uniforms, C, breathe } from './kit'
import { BOARD, SPOTS, toWorld } from './layout'
import { doll } from './figures'
import { buildPlaces } from './places'
import { Toys } from './props'
import { buildRoads, buildStopRings, onRoad, route } from './roads'
import { loadSignFonts, signMaterials } from './signs'
import { buildSky, DAY, NIGHT } from './sky'
import { buildTour, distanceAt, ScrollMap } from './tour'

const CAR_R = 1.25
const START = { x: -1.9, z: 29, heading: Math.PI }
const UNITS_PER_KM = 100 // for the meter

export async function startWorld(canvas: HTMLCanvasElement) {
  await loadSignFonts()
  const app = useApp.getState
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const coarse = window.matchMedia('(pointer: coarse)').matches

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  // Graphics built into the processor get one pixel per point to start with.
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const weak = coarse || /intel|iris|uhd|radeon\(tm\) (graphics|vega)|radeon graphics|mali|adreno|swiftshader|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, coarse ? 1.5 : weak ? 1 : 1.75))
  renderer.debug.checkShaderErrors = import.meta.env.DEV // reading the log back is slow
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.NeutralToneMapping // keeps lacquer colours pure
  renderer.toneMappingExposure = 0.92

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 420)
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

  /* ---------- light ---------- */
  const ext = coarse ? 36 : 44
  const sky = buildSky(scene, coarse ? 1024 : 2048, ext)
  // Shadow stand-ins come into view only while the shadow map is drawn.
  renderer.shadowMap.autoUpdate = false
  const aim = sky.sun.shadow.updateMatrices.bind(sky.sun.shadow)
  sky.sun.shadow.updateMatrices = (l) => { camera.layers.enable(SHADE_LAYER); aim(l) }
  let lightF = -1
  function applyLight() {
    sky.set(lightF)
    for (const m of signMaterials) m.emissiveIntensity = lerp(0.06, 0.62, sky.night)
  }

  /* ---------- build ---------- */
  const city = await buildCity()
  const rings = buildStopRings(Object.fromEntries(PLACES.map((p) => [p.id, p.color])))
  scene.add(city.group, buildRoads(), rings)
  const places = await buildPlaces()
  const circles: Circle[] = [...city.circles], boxes: Box[] = [...city.boxes]
  for (const p of places) {
    scene.add(p.group, p.marker)
    const s = SPOTS[p.id]
    for (const [cx, cz, w, d] of s.solids) {
      const [x, z] = toWorld(s, cx, cz)
      const turned = Math.abs(Math.sin(s.ry)) > 0.5
      boxes.push({ x, z, hw: (turned ? d : w) / 2, hd: (turned ? w : d) / 2 })
    }
  }
  const toys = new Toys()
  boxes.push({ x: 0, z: -2.4, hw: 7.9, hd: 1.1 }) // plinth under the name
  toys.onHit = (f) => knock(f)
  scene.add(toys.group)

  // Passers-by who jump when you honk.
  const crowd = ([[-11, -20.6], [5.6, -23], [-5.7, 22.6], [19, 5.6], [-20, -5.7], [33, 41.7], [-12, 41.6], [42.3, -8], [-42.2, -6], [41.8, 24], [-54, 4], [-8, -42]] as const).map(([x, z], i) => {
    const k = new Kit()
    const dress = [C.kumkum, C.teal, C.violet, C.pinkDeep, C.parrot, C.orange, C.blue][i % 7], band = [C.turmeric, C.white, C.indigo][i % 3]
    doll(k, 0, 0, dress, band)
    const g = k.build(false), cast = new Kit()
    cast.cyl(0.18, 0.38, 1.1, C.ink, 0, 0, 0, { seg: 7 }); cast.geo(new THREE.IcosahedronGeometry(0.27, 0), C.ink, 0, 1.38, 0)
    g.add(cast.build(true, shade))
    g.position.set(x, 0.03, z); g.rotation.y = i * 1.3
    scene.add(g)
    circles.push({ x, z, r: 0.45 })
    return { g, vy: 0 }
  })

  const auto = buildAuto()
  scene.add(auto.root)

  const puff = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshStandardMaterial({ color: '#e9ecf4', transparent: true, opacity: 0.5, depthWrite: false, roughness: 1 }), 12)
  puff.frustumCulled = false
  scene.add(puff)
  const puffs = Array.from({ length: 12 }, () => ({ life: 1, p: new THREE.Vector3() }))
  let puffTimer = 0, puffNext = 0

  /* ---------- vehicle state ---------- */
  const car = { pos: new THREE.Vector3(START.x, 0, START.z), heading: START.heading, v: 0, steer: 0, lean: 0, pitch: 0, spin: 0, bob: 0 }
  const vel = new THREE.Vector3()
  const keys = new Set<string>()
  let ride: { curve: THREE.CatmullRomCurve3; len: number; s: number; id: PlaceId } | null = null
  let parkedAt: PlaceId | null = null
  let zoneExit: PlaceId | null = null

  /* ---------- scroll tour ---------- */
  const tour = buildTour(START.x, START.z, START.heading)
  const map = new ScrollMap()
  const trip = { s: 0, f: -1, stop: -1, cut: true }

  /* ---------- commands ---------- */
  const set = app().set
  function arrive(id: PlaceId) {
    ride = null
    car.v = 0
    parkedAt = id
    const s = app()
    set({ mode: 'parked', place: id, near: null, visited: s.visited.includes(id) ? s.visited : [...s.visited, id] })
    keys.clear()
  }
  drive.start = () => {
    // Already standing in a stop: say nothing until the auto has left it.
    zoneExit = PLACES.find((p) => Math.hypot(car.pos.x - SPOTS[p.id].stop[0], car.pos.z - SPOTS[p.id].stop[1]) < 6.5)?.id ?? null
    set({ mode: 'drive', place: null, night: sky.night > 0.5 })
    yaw = 0
    car.v = 0
  }
  drive.tour = () => {
    ride = null; parkedAt = null; keys.clear()
    set({ mode: 'tour', place: null, near: null, hover: null, listOpen: false })
    trip.cut = true; snap = true
  }
  drive.cut = () => { trip.cut = true; snap = true }
  drive.rideTo = (id) => {
    const spot = SPOTS[id]
    set({ listOpen: false, hover: null })
    if (parkedAt === id) { arrive(id); return }
    const pts = route([car.pos.x, car.pos.z], spot, car.heading)
    parkedAt = null
    if (pts.length < 2) { arrive(id); return }
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
    curve.arcLengthDivisions = 600
    ride = { curve, len: curve.getLength(), s: 0, id }
    set({ mode: 'ride', place: id, near: null })
    yaw = 0
    if (reduced.matches) drive.skip()
  }
  drive.skip = () => {
    if (!ride) return
    const end = ride.curve.getPointAt(1), tan = ride.curve.getTangentAt(1)
    meter.km += (ride.len - ride.s) / UNITS_PER_KM
    car.pos.copy(end); car.heading = Math.atan2(tan.x, tan.z)
    const id = ride.id
    arrive(id)
    snap = true
  }
  drive.getOff = () => { const id = app().near; if (id) arrive(id) }
  drive.leave = () => {
    zoneExit = parkedAt
    parkedAt = null
    set({ mode: 'drive', place: null })
  }
  drive.honk = () => {
    horn()
    for (const p of crowd) if (p.g.position.distanceTo(car.pos) < 26 && p.g.position.y < 0.1) p.vy = 5 + Math.random() * 2
  }

  /* ---------- input ---------- */
  const typing = (e: KeyboardEvent) => {
    const el = e.target as HTMLElement
    return el.closest?.('input,textarea,select,dialog') || ((e.key === 'Enter' || e.key === ' ') && el.closest?.('a,button'))
  }
  const DRIVE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']
  const onKey = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e)) return
    const s = app()
    if (s.listOpen) return
    if (s.mode === 'tour') { if (e.code === 'KeyH' && !e.repeat) drive.honk(); return } // the keys scroll the page
    if (DRIVE_KEYS.includes(e.code)) {
      if (s.mode === 'parked') return // let the panel scroll
      e.preventDefault()
      // Taking the wheel ends a ride.
      if (s.mode === 'ride' && e.code !== 'Space') { ride = null; set({ mode: 'drive', place: null }) }
      keys.add(e.code)
      if (!s.drove) set({ drove: true })
    }
    if (e.repeat) return
    if (e.code === 'KeyH') drive.honk()
    if ((e.code === 'KeyE' || e.code === 'Enter') && s.mode === 'drive' && s.near) { e.preventDefault(); drive.getOff() }
    if (e.code === 'Escape') { if (s.mode === 'parked') drive.leave(); else if (s.mode === 'ride') { ride = null; set({ mode: 'drive', place: null }) } }
  }
  const offKey = (e: KeyboardEvent) => keys.delete(e.code)
  const blur = () => keys.clear()
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', offKey)
  window.addEventListener('blur', blur)

  // Drag to look around, click a building to ride there.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
  const hits = places.map((p) => p.hit)
  let yaw = 0, drag: { x: number; yaw: number; moved: boolean } | null = null
  const pick = (e: PointerEvent): PlaceId | null => {
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    ray.setFromCamera(ndc, camera)
    const h = ray.intersectObjects(hits, false)[0]
    return h && h.distance < 110 ? (h.object.userData.place as PlaceId) : null
  }
  const down = (e: PointerEvent) => { if (app().mode === 'tour') return; drag = { x: e.clientX, yaw, moved: false }; canvas.setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1; pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    if (drag) {
      const dx = e.clientX - drag.x
      if (Math.abs(dx) > 5) drag.moved = true
      if (drag.moved && app().mode === 'drive') yaw = drag.yaw - dx * 0.006
      return
    }
    if (e.pointerType !== 'mouse') return
    const id = app().mode === 'tour' ? null : pick(e)
    if (id !== app().hover) set({ hover: id })
    canvas.style.cursor = id ? 'pointer' : ''
  }
  const lift = (e: PointerEvent) => {
    const wasClick = drag && !drag.moved
    drag = null
    if (wasClick && app().mode !== 'tour') { const id = pick(e); if (id && !(app().mode === 'parked' && parkedAt === id)) drive.rideTo(id) }
  }
  const pointer = { x: 0, y: 0 }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', lift)
  canvas.addEventListener('pointercancel', () => { drag = null })
  canvas.addEventListener('pointerleave', () => { if (app().hover) set({ hover: null }) })

  // Let touches scroll the page while touring.
  canvas.style.touchAction = 'pan-y'
  const unsub = useApp.subscribe((s, p) => {
    if (s.sound !== p.sound) setEngine(s.sound)
    if (s.mode !== p.mode) canvas.style.touchAction = s.mode === 'tour' ? 'pan-y' : 'none'
  })

  /* ---------- resize ---------- */
  let W = 1, H = 1
  const resize = () => {
    W = window.innerWidth; H = canvas.clientHeight || window.innerHeight
    map.measure()
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize', resize)
  resize()

  /* ---------- driving ---------- */
  function collide() {
    let bump = 0
    const push = (nx: number, nz: number, d: number) => {
      car.pos.x += nx * d; car.pos.z += nz * d
      const into = -(vel.x * nx + vel.z * nz)
      if (into > 0) {
        bump = Math.max(bump, into)
        vel.x += nx * into * 1.25; vel.z += nz * into * 1.25
        const f = vel.x * Math.sin(car.heading) + vel.z * Math.cos(car.heading)
        car.v = clamp(f, -6, 20)
      }
    }
    for (const c of circles) {
      const dx = car.pos.x - c.x, dz = car.pos.z - c.z, d = Math.hypot(dx, dz), reach = c.r + CAR_R * 0.82
      if (d < reach && d > 1e-4) push(dx / d, dz / d, reach - d)
    }
    for (const b of boxes) {
      const dx = car.pos.x - clamp(car.pos.x, b.x - b.hw, b.x + b.hw), dz = car.pos.z - clamp(car.pos.z, b.z - b.hd, b.z + b.hd)
      const d = Math.hypot(dx, dz)
      if (d > 1e-4 && d < CAR_R) push(dx / d, dz / d, CAR_R - d)
      else if (d <= 1e-4) {
        // Inside a box: leave by the nearest wall.
        const px = b.hw - Math.abs(car.pos.x - b.x), pz = b.hd - Math.abs(car.pos.z - b.z)
        if (px < pz) push(Math.sign(car.pos.x - b.x) || 1, 0, px + CAR_R); else push(0, Math.sign(car.pos.z - b.z) || 1, pz + CAR_R)
      }
    }
    // Lake shore and board edge.
    const L = { x: 73, z: 8, rx: 16.2, rz: 21.2 }
    const ex = (car.pos.x - L.x) / L.rx, ez = (car.pos.z - L.z) / L.rz, e = Math.hypot(ex, ez)
    if (e < 1) { const gx = ex / L.rx, gz = ez / L.rz, l = Math.hypot(gx, gz) || 1; push(gx / l, gz / l, (1 - e) * Math.min(L.rx, L.rz)) }
    const mx = BOARD.hx - 4, mz = BOARD.hz - 4
    if (car.pos.x > mx) push(-1, 0, car.pos.x - mx); if (car.pos.x < -mx) push(1, 0, -mx - car.pos.x)
    if (car.pos.z > mz) push(0, -1, car.pos.z - mz); if (car.pos.z < -mz) push(0, 1, -mz - car.pos.z)
    if (bump > 3) { car.bob = Math.min(0.5, bump * 0.04); knock(bump) }
  }

  function driveStep(dt: number, active: boolean) {
    const k = (a: string, b: string) => keys.has(a) || keys.has(b)
    let throttle = active ? (k('ArrowUp', 'KeyW') ? 1 : 0) - (k('ArrowDown', 'KeyS') ? 1 : 0) : 0
    let turn = active ? (k('ArrowLeft', 'KeyA') ? 1 : 0) - (k('ArrowRight', 'KeyD') ? 1 : 0) : 0
    const st = drive.stick
    if (active && st.on) { throttle = -st.y; turn = -st.x * (throttle < -0.2 ? -1 : 1) }
    const brake = active && keys.has('Space')
    const top = onRoad(car.pos.x, car.pos.z) ? 19 : 11
    const before = car.v
    if (throttle > 0) car.v += throttle * (car.v < 0 ? 34 : 13) * dt
    else if (throttle < 0) car.v += throttle * (car.v > 0 ? 30 : 8) * dt
    else car.v -= car.v * Math.min(1, (active ? 0.9 : 3.4) * dt) + Math.sign(car.v) * Math.min(Math.abs(car.v), 1.6 * dt)
    if (brake) car.v -= Math.sign(car.v) * Math.min(Math.abs(car.v), 36 * dt)
    if (car.v > top) car.v = Math.max(top, car.v - 22 * dt)
    car.v = Math.max(car.v, -6)
    const grip = clamp(Math.abs(car.v) / 5, 0, 1)
    car.steer = damp(car.steer, turn * lerp(0.62, 0.3, clamp(Math.abs(car.v) / 19, 0, 1)), 9, dt)
    car.heading += (car.v / 2.3) * Math.tan(car.steer) * dt * lerp(0.9, 0.62, grip)
    vel.set(Math.sin(car.heading) * car.v, 0, Math.cos(car.heading) * car.v)
    car.pos.addScaledVector(vel, dt)
    collide()
    const bump = toys.hit(car.pos, vel, CAR_R)
    if (bump > 1) { car.v *= 0.94; car.bob = Math.min(0.3, bump * 0.02) }
    car.lean = damp(car.lean, -car.steer * Math.abs(car.v) * 0.017, 7, dt)
    car.pitch = damp(car.pitch, clamp((car.v - before) / Math.max(dt, 0.001), -24, 16) * -0.0032, 7, dt)
    auto.brake.emissiveIntensity = throttle < 0 && car.v > 0.5 || brake ? 2.4 : 0.35 + sky.night * 0.7
  }

  function rideStep(dt: number) {
    const r = ride!
    const left = r.len - r.s
    const u = clamp(r.s / r.len, 0, 1), ahead = clamp((r.s + 5) / r.len, 0, 1)
    const t0 = r.curve.getTangentAt(u), t1 = r.curve.getTangentAt(ahead)
    const bend = t0.angleTo(t1)
    const want = Math.min(lerp(17, 8, clamp(bend * 1.5, 0, 1)), Math.sqrt(2 * 8 * Math.max(left, 0)) + 0.4)
    const before = car.v
    car.v = car.v < want ? Math.min(want, Math.max(car.v, 0.5) + 10 * dt) : Math.max(want, car.v - 20 * dt)
    r.s += car.v * dt
    const p = r.curve.getPointAt(clamp(r.s / r.len, 0, 1))
    vel.set(p.x - car.pos.x, 0, p.z - car.pos.z).divideScalar(Math.max(dt, 0.001))
    car.pos.x = p.x; car.pos.z = p.z
    const goal = Math.atan2(t0.x, t0.z), d = angleDiff(car.heading, goal)
    car.heading += d * (1 - Math.exp(-8 * dt))
    car.steer = damp(car.steer, clamp(angleDiff(goal, Math.atan2(t1.x, t1.z)) * 0.9, -0.5, 0.5), 8, dt)
    car.lean = damp(car.lean, -car.steer * car.v * 0.014, 6, dt)
    car.pitch = damp(car.pitch, clamp((car.v - before) / Math.max(dt, 0.001), -20, 14) * -0.003, 6, dt)
    auto.brake.emissiveIntensity = car.v < before - 0.02 ? 2.4 : 0.35 + sky.night * 0.7
    toys.hit(car.pos, vel, CAR_R)
    if (left < 0.25) arrive(r.id)
  }

  function tourStep(dt: number, still: boolean) {
    const y = window.scrollY
    const { f, stop } = map.read(y)
    // With reduced motion the auto is simply at the nearest stop.
    trip.f = still && stop < 0 ? Math.round(f) : f
    trip.stop = stop
    const goal = distanceAt(tour, trip.f)
    const before = trip.s
    if (trip.cut || still) { trip.s = goal; snap = snap || trip.cut || Math.abs(goal - before) > 1 } else trip.s = damp(trip.s, goal, 5.5, dt)
    const a = tour.at(trip.s), b = tour.at(trip.s + 5)
    const v = trip.cut ? 0 : (trip.s - before) / Math.max(dt, 0.001)
    const was = car.v
    vel.set(a.x - car.pos.x, 0, a.z - car.pos.z).divideScalar(Math.max(dt, 0.001))
    car.v = clamp(damp(car.v, v, 12, dt), -40, 60)
    car.pos.x = a.x; car.pos.z = a.z
    const goalH = Math.atan2(a.tan.x, a.tan.z)
    const bend = angleDiff(goalH, Math.atan2(b.tan.x, b.tan.z))
    if (trip.cut) { car.heading = goalH; camHeading = goalH } else car.heading += angleDiff(car.heading, goalH) * (1 - Math.exp(-10 * dt))
    car.steer = damp(car.steer, clamp(bend * 0.9, -0.5, 0.5) * clamp(Math.abs(car.v), 0, 1), 8, dt)
    car.lean = damp(car.lean, clamp(-car.steer * car.v * 0.014, -0.16, 0.16), 6, dt)
    car.pitch = damp(car.pitch, clamp((car.v - was) / Math.max(dt, 0.001), -20, 14) * -0.002, 5, dt)
    auto.brake.emissiveIntensity = car.v < was - 0.05 && car.v > 0.5 ? 2.4 : 0.35 + sky.night * 0.7
    meter.km = trip.s / UNITS_PER_KM
    meter.trip = trip.s / tour.total
    trip.cut = false
    const id = stop >= 0 ? PLACES[stop].id : null
    const st = app()
    if (id !== st.place) set(id && !st.visited.includes(id) ? { place: id, visited: [...st.visited, id] } : { place: id })
    const top = y < window.innerHeight * 0.3
    if (top !== st.top) set({ top })
  }

  /* ---------- camera ---------- */
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3()
  const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3(), p2 = new THREE.Vector3(), l2 = new THREE.Vector3()
  let camHeading = car.heading, shift = 0, shiftY = 0, snap = true, blend = 0

  function chase(narrow: boolean, dt: number) {
    const follow = car.v < -1 ? 0.8 : 2.8
    camHeading += angleDiff(camHeading, car.heading) * (1 - Math.exp(-follow * dt))
    const h = camHeading + yaw, v = Math.min(Math.abs(car.v), 22)
    const back = (narrow ? 11.5 : 9.6) + v * 0.16, high = (narrow ? 6 : 4.5) + v * 0.05
    wantPos.set(car.pos.x - Math.sin(h) * back, high, car.pos.z - Math.cos(h) * back)
    wantLook.set(car.pos.x + Math.sin(h) * 4.5, 1.7, car.pos.z + Math.cos(h) * 4.5)
  }
  function showcase(id: PlaceId, narrow: boolean, t: number, still: boolean) {
    const s = SPOTS[id]
    const [cx, cz] = toWorld(s, s.cam[0], s.cam[2] * (narrow ? s.tall ?? 1.25 : 1)), [lx, lz] = toWorld(s, s.look[0], s.look[2])
    p2.set(cx + (still ? 0 : Math.sin(t * 0.25) * 0.5), s.cam[1] * (narrow ? 1.2 : 1), cz)
    l2.set(lx, s.look[1], lz)
  }

  // For close looks at the models while developing.
  const free = { on: false, pos: [0, 0, 0] as [number, number, number], at: [0, 0, 0] as [number, number, number] }

  function cameraStep(dt: number, t: number) {
    const { mode } = app()
    const narrow = W / H < 0.9, wide = W >= 768
    const still = reduced.matches
    let rate = 5, side = 0, lift = 0
    const room = Math.min(500, W * (W < 1024 ? 0.5 : 0.42)) / 2
    if (mode === 'tour') {
      chase(narrow, dt)
      // Near a stop, swing round to look at it.
      let best = 0, bd = Infinity
      tour.stops.forEach((st, i) => { const d = Math.abs(st - trip.s); if (d < bd) { bd = d; best = i } })
      const w = 1 - THREE.MathUtils.smoothstep(bd, 1, 13)
      if (w > 0) { showcase(PLACES[best].id, narrow, t, still); wantPos.lerp(p2, w); wantLook.lerp(l2, w) }
      side = wide ? (best % 2 ? -1 : 1) * w * room : 0
      lift = wide ? 0 : w * H * 0.16
      // Open on the name.
      const h = 1 - THREE.MathUtils.smoothstep(trip.s, 0, 9)
      if (h > 0) {
        const sway = still ? 0 : Math.sin(t * 0.2) * 0.6 + pointer.x * 0.8
        if (narrow) { p2.set(-2.2 + sway, 9.5, 53); l2.set(-0.1, 3, 0) } else { p2.set(-7 + sway, 5.4 - pointer.y * (still ? 0 : 0.4), 41); l2.set(1.5, 3, 0) }
        wantPos.lerp(p2, h); wantLook.lerp(l2, h)
        lift = lerp(lift, wide ? H * 0.03 : H * 0.14, h)
        side = lerp(side, wide ? -W * 0.1 : 0, h)
      }
      rate = lerp(5.5, 3.2, Math.max(w, h))
      blend = 1
    } else if (mode === 'parked' && parkedAt) {
      showcase(parkedAt, narrow, t, still)
      wantPos.copy(p2); wantLook.copy(l2)
      camHeading = car.heading
      side = wide ? room : 0
      lift = wide ? 0 : H * 0.27
      rate = 2.6
      blend = 0
    } else {
      if (!drag && Math.abs(car.v) > 2) yaw = damp(yaw, 0, 2, dt)
      chase(narrow, dt)
      rate = lerp(2.6, 9, blend)
      blend = Math.min(1, blend + dt * 0.8)
    }
    if (snap || still) { camPos.copy(wantPos); camLook.copy(wantLook); shift = side; shiftY = lift; snap = false } else {
      const f = 1 - Math.exp(-rate * dt)
      camPos.lerp(wantPos, f); camLook.lerp(wantLook, f)
    }
    camera.position.copy(camPos)
    camera.lookAt(camLook)
    if (import.meta.env.DEV && free.on) { camera.position.set(...free.pos); camera.lookAt(...free.at); camera.clearViewOffset(); return }
    // Keep the subject clear of the card: to the side on desktop, above on phones.
    shift = damp(shift, side, 4, dt)
    shiftY = damp(shiftY, lift, 4, dt)
    if (Math.abs(shift) > 0.5 || Math.abs(shiftY) > 0.5) camera.setViewOffset(W, H, shift, shiftY, W, H)
    else if (camera.view?.enabled) camera.clearViewOffset()
    const fov = damp(camera.fov, 42 + (mode === 'drive' || mode === 'ride' ? Math.min(Math.abs(car.v), 20) * 0.45 : 0), 4, dt)
    if (Math.abs(fov - camera.fov) > 0.005) { camera.fov = fov; camera.updateProjectionMatrix() }
  }

  /* ---------- frame ---------- */
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3()
  let last = performance.now(), T = 0, raf = 0, frames = 0
  // Frame times, and the sharpness they allow.
  let spent = 0, counted = 0, tried: { ratio: number; avg: number } | null = null, settled = false, quick = 0
  const full = renderer.getPixelRatio()

  function frame(now: number) {
    raf = requestAnimationFrame(frame)
    // Fast screens get 60 to 100 frames a second, not 144 and up.
    if (now - last < 9.5) return
    const raw = (now - last) / 1000
    last = now
    const dt = Math.min(raf ? raw : 0, 0.05)
    T += dt
    const still = reduced.matches
    const s = app()

    const before = car.pos.x, beforeZ = car.pos.z
    if (s.mode === 'tour') tourStep(dt, still)
    else if (s.mode === 'ride' && ride) rideStep(dt)
    else driveStep(dt, s.mode === 'drive' && !s.listOpen)
    if (s.mode !== 'tour') meter.km += Math.hypot(car.pos.x - before, car.pos.z - beforeZ) / UNITS_PER_KM
    engineSpeed(car.v)
    toys.step(dt, car.pos)

    // Which stop are we in?
    if (s.mode === 'drive') {
      let near: PlaceId | null = null
      for (const p of PLACES) {
        const [sx, sz] = SPOTS[p.id].stop
        const d = Math.hypot(car.pos.x - sx, car.pos.z - sz)
        if (zoneExit === p.id && d > 9) zoneExit = null
        if (d < 6.5 && zoneExit !== p.id) near = p.id
      }
      if (near !== s.near) set({ near })
    }

    // Pose the auto.
    const speed = Math.abs(car.v)
    car.spin += (car.v / 0.38) * dt
    car.bob = damp(car.bob, 0, 6, dt)
    const idle = still ? 0 : Math.sin(T * 34) * 0.006 * (1 - clamp(speed / 6, 0, 1)) + Math.sin(T * 13) * 0.012 * clamp(speed / 12, 0, 1)
    const onKerb = !onRoad(car.pos.x, car.pos.z) && !still ? Math.sin(T * 19) * 0.03 * clamp(speed / 8, 0, 1) : 0
    const island = Math.hypot(car.pos.x, car.pos.z) < 10 ? 0.28 : 0.08
    car.pos.y = damp(car.pos.y, island, 14, dt)
    auto.root.position.set(car.pos.x, car.pos.y, car.pos.z)
    auto.root.rotation.y = car.heading
    auto.body.position.y = idle + onKerb + car.bob * Math.abs(Math.sin(T * 22))
    auto.body.rotation.set(car.pitch, 0, car.lean)
    auto.front.rotation.y = car.steer
    for (const w of auto.wheels) w.rotation.x = car.spin

    // Exhaust
    puffTimer -= dt
    if (!still && puffTimer < 0) {
      puffTimer = speed > 1 ? 0.12 : 0.4
      const p = puffs[puffNext++ % puffs.length]
      p.life = 0
      p.p.set(car.pos.x - Math.sin(car.heading) * 1.7 + Math.cos(car.heading) * 0.4, 0.45, car.pos.z - Math.cos(car.heading) * 1.7 - Math.sin(car.heading) * 0.4)
    }
    puffs.forEach((p, i) => {
      p.life = Math.min(1, p.life + dt * 1.1); p.p.y += dt * 0.5
      const size = p.life >= 1 ? 0.0001 : (0.5 + p.life * 1.6) * (1 - p.life)
      puff.setMatrixAt(i, m4.compose(p.p, q4.identity(), s3.setScalar(size)))
    })
    puff.instanceMatrix.needsUpdate = true

    for (const c of crowd) if (c.vy !== 0 || c.g.position.y > 0.04) {
      c.vy -= 20 * dt; c.g.position.y = Math.max(0.03, c.g.position.y + c.vy * dt)
      if (c.g.position.y <= 0.03) c.vy = 0
      c.g.rotation.y += dt * 3 * (c.vy !== 0 ? 1 : 0)
    }

    rings.visible = s.mode !== 'tour'
    for (const tick of city.ticks) tick(T, dt, still)
    for (const p of places) {
      const d = Math.hypot(p.group.position.x - camPos.x, p.group.position.z - camPos.z)
      p.near.visible = d < 46; p.far.visible = !p.near.visible
      if (d < 75 || frames < 2) for (const tick of p.ticks) tick(T, dt, still)
      p.marker.visible = s.mode !== 'tour' && parkedAt !== p.id && Math.hypot(p.marker.position.x - camPos.x, p.marker.position.z - camPos.z) > 9
      p.marker.rotation.y = still ? 0 : T * 2.2
      p.marker.position.y = 3 + (still ? 0 : Math.sin(T * 2 + p.group.position.x) * 0.18)
    }

    const lightGoal = s.mode === 'tour' ? trip.f : s.night === sky.night > 0.5 ? lightF : s.night ? NIGHT : DAY
    if (lightF !== lightGoal) {
      lightF = still || frames < 2 ? lightGoal : Math.abs(lightGoal - lightF) < 0.004 ? lightGoal : damp(lightF, lightGoal, 3, dt)
      applyLight()
    }

    cameraStep(dt, T)
    // Light follows the subject so shadows stay sharp.
    const at = s.mode === 'parked' ? parkedAt : s.mode === 'tour' ? s.place : null
    const ahead = s.mode === 'tour' && s.top ? 18 : 14
    const fx = at ? SPOTS[at].origin[0] * 0.6 + car.pos.x * 0.4 : car.pos.x + Math.sin(car.heading) * ahead
    const fz = at ? SPOTS[at].origin[1] * 0.6 + car.pos.z * 0.4 : car.pos.z + Math.cos(car.heading) * ahead
    sky.follow(fx, fz, camera.position, T, still)
    camera.updateMatrixWorld()
    city.view(camera)

    uniforms.lampTo.value.set(Math.sin(car.heading), -0.1, Math.cos(car.heading)).normalize()
    uniforms.lampAt.value.set(car.pos.x, 1, car.pos.z).addScaledVector(uniforms.lampTo.value, 1.4)
    if (frames < 4 || frames % (speed > 0.6 || s.mode === 'ride' ? (weak ? 2 : 1) : 3) === 0) renderer.shadowMap.needsUpdate = true
    renderer.render(scene, camera)
    camera.layers.disable(SHADE_LAYER)

    frames++
    if (frames === 2) set({ ready: true })
    // Step resolution down on machines that cannot keep up.
    if (T > 3 && raw < 0.25 && !settled) { spent += raw; counted++ }
    if (counted === 40) {
      const avg = spent / counted, ratio = renderer.getPixelRatio()
      spent = counted = 0
      if (tried && avg > tried.avg * 0.94) { renderer.setPixelRatio(tried.ratio); resize(); settled = true } // pixels were not the trouble
      else if (avg > 0.0185 && ratio > 0.7) { tried = { ratio, avg }; renderer.setPixelRatio(Math.max(0.7, ratio * 0.85)); resize() }
      else {
        tried = null
        // Room to spare for a while: sharpen up again, once.
        quick = avg < 0.0145 ? quick + 1 : 0
        if (quick === 6 && ratio < full) { renderer.setPixelRatio(full); resize() }
      }
    }
  }

  applyLight()
  await breathe()
  // Let the graphics driver prepare every material side by side, without holding up the page.
  city.view(camera)
  await renderer.compileAsync(scene, camera)
  last = performance.now()
  raf = requestAnimationFrame((n) => { last = n; frame(n) })
  if (import.meta.env.DEV) Object.assign(window, { __world: { car, camera, scene, renderer, toys, drive, useApp, trip, tour, free } })

  return () => {
    cancelAnimationFrame(raf)
    unsub()
    map.dispose()
    setEngine(false)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('keyup', offKey)
    window.removeEventListener('blur', blur)
    window.removeEventListener('resize', resize)
    renderer.dispose()
  }
}
