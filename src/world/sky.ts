// One day in the city: morning at the first stop, a shower on the lake road, night at the post office.
import * as THREE from 'three'
import { clamp, lerp, uniforms } from './kit'

interface Key {
  top: string; low: string; sun: string; hemi: string; ground: string
  sunI: number; hemiI: number; env: number; night: number
  /** Where the light comes from. */
  dir: [number, number, number]
}

const k = (top: string, low: string, sun: string, sunI: number, hemi: string, ground: string, hemiI: number, env: number, night: number, dir: [number, number, number]): Key =>
  ({ top, low, sun, sunI, hemi, ground, hemiI, env, night, dir })

// Index 0 is the start of the trip, then one key for each stop.
const KEYS: Key[] = [
  k('#8cc4dd', '#fbe3d2', '#ffd9a4', 2.5, '#eef4ff', '#9fb884', 1.0, 0.55, 0, [46, 44, 34]), // sunrise
  k('#79bddd', '#f1efe6', '#ffe6bd', 2.7, '#f1f6ff', '#9fb884', 1.1, 0.58, 0, [36, 50, -34]), // breakfast
  k('#6fb9dc', '#def0f3', '#fff0d6', 2.8, '#f3f7ff', '#9fb884', 1.15, 0.6, 0, [32, 58, -32]), // late morning
  k('#63b1da', '#d6edf5', '#fff6e4', 2.8, '#f5f9ff', '#9fb884', 1.2, 0.62, 0, [24, 64, -30]), // noon
  k('#6fa9cf', '#fbdcb4', '#ffcf86', 2.8, '#fff1df', '#a3a474', 1.0, 0.55, 0, [-46, 40, 30]), // golden hour
  k('#7a86c4', '#ffb48f', '#ff9d62', 2.5, '#ffd9cf', '#8c8a78', 0.95, 0.46, 0.16, [-56, 28, 24]), // sunset
  k('#3d4590', '#d98aa6', '#d88fb4', 1.3, '#a59ad8', '#555a86', 1.0, 0.36, 0.62, [-40, 40, 30]), // dusk
  k('#121c49', '#46498f', '#9fb4ff', 0.9, '#6474cc', '#2a3466', 1.05, 0.24, 1, [-34, 58, 18]), // evening
  k('#0b1233', '#333d7c', '#9fb4ff', 0.95, '#5a6bc0', '#26305e', 1.0, 0.22, 1, [34, 62, 36]), // night
]
// A shower passes over the lake road, between the tower and the gullak.
const SHOWER = k('#7b8ba3', '#b9c6d0', '#dfe7f2', 1.2, '#d6e0ee', '#7f9a86', 1.35, 0.5, 0.12, [-30, 62, 16])
const SHOWER_AT = 2.52, SHOWER_SPAN = 0.4
export const DAY = 3, NIGHT = 8

export function buildSky(scene: THREE.Scene, shadowSize: number, ext: number) {
  const u = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, uNight: uniforms.night, sunDir: { value: new THREE.Vector3(0, 1, 0) }, sunCol: { value: new THREE.Color() } }
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(330, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: u,
      vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,low,sunDir,sunCol; uniform float uNight;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
        void main(){ vec3 c=mix(low,top,smoothstep(-.02,.5,d.y));
          vec2 g=vec2(atan(d.x,d.z)*46.,d.y*70.); vec2 i=floor(g); vec2 f=fract(g)-.5;
          c+=step(.955,h(i))*smoothstep(.16,.02,length(f))*smoothstep(.08,.3,d.y)*uNight*.8;
          // Glow on the sun's side of the sky, warmest near the horizon.
          float s=max(dot(normalize(d*vec3(1.,.5,1.)),normalize(sunDir*vec3(1.,.5,1.))),0.);
          c+=sunCol*pow(s,7.)*.22*(1.-uNight)*smoothstep(.75,.0,d.y);
          // A crescent moon over the north road.
          vec3 m=normalize(vec3(.46,.4,-.8)); float a=dot(d,m), b=dot(d,normalize(m+vec3(.028,.016,.0)));
          c+=(smoothstep(.99885,.99905,a)*(1.-smoothstep(.9987,.9991,b)*.94)+pow(max(a,0.),260.)*.35)*vec3(1.,.95,.8)*smoothstep(.45,.95,uNight);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  const hemi = new THREE.HemisphereLight()
  const sun = new THREE.DirectionalLight()
  sun.castShadow = true
  sun.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 5, far: 200 })
  sun.shadow.bias = -0.0006
  sun.shadow.normalBias = 0.05
  dome.renderOrder = 2 // last, so the sky is only worked out where it shows
  scene.add(dome, hemi, sun, sun.target)
  const fog = new THREE.Fog('#ffffff', 70, 230)
  scene.fog = fog

  // Rain falls in a box that travels with the camera.
  const N = 900, H = 26
  const pos = new Float32Array(N * 6), end = new Float32Array(N * 2)
  for (let i = 0; i < N; i++) {
    const x = (Math.random() - 0.5) * 60, y = Math.random() * H, z = (Math.random() - 0.5) * 60
    pos.set([x, y, z, x, y, z], i * 6)
    end.set([0, 1], i * 2)
  }
  const rg = new THREE.BufferGeometry()
  rg.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  rg.setAttribute('e', new THREE.BufferAttribute(end, 1))
  const rainU = { t: { value: 0 }, a: { value: 0 } }
  const rain = new THREE.LineSegments(rg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: rainU,
    vertexShader: `attribute float e; uniform float t; varying float v;
      void main(){ vec3 p=position; float s=24.+fract(p.x*7.3)*10.; p.y=mod(p.y-t*s,${H.toFixed(1)})+e*.9; p.x+=e*.1; v=e; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: 'uniform float a; varying float v; void main(){ gl_FragColor=vec4(.93,.97,1.,a*mix(.5,.1,v)); }',
  }))
  rain.frustumCulled = false
  scene.add(rain)

  const ca = new THREE.Color(), cb = new THREE.Color(), cc = new THREE.Color()
  const mix = (a: string, b: string, t: number, out: THREE.Color) => out.lerpColors(ca.set(a), cb.set(b), t)
  let dir: [number, number, number] = [34, 62, 40], night = 0
  const grid = (ext * 2) / shadowSize

  return {
    sun,
    get night() { return night },
    /** f is the fractional stop number, -1 at the start. */
    set(f: number) {
      // How deep into the shower.
      const w = clamp(1 - Math.abs(f - SHOWER_AT) / SHOWER_SPAN, 0, 1), wet = w * w * (3 - 2 * w)
      const v = clamp(f + 1, 0, KEYS.length - 1), i = Math.min(Math.floor(v), KEYS.length - 2), t = v - i
      const a = KEYS[i], b = KEYS[i + 1]
      const tint = (p: 'top' | 'low' | 'sun' | 'hemi' | 'ground', out: THREE.Color) => { mix(a[p], b[p], t, out); out.lerp(cc.set(SHOWER[p]), wet) }
      const val = (p: 'sunI' | 'hemiI' | 'env' | 'night') => lerp(lerp(a[p], b[p], t), SHOWER[p], wet)
      tint('top', u.top.value)
      tint('low', u.low.value)
      fog.color.copy(u.low.value).lerp(u.top.value, 0.18)
      tint('sun', sun.color)
      tint('hemi', hemi.color)
      tint('ground', hemi.groundColor)
      sun.intensity = val('sunI')
      hemi.intensity = val('hemiI')
      scene.environmentIntensity = val('env')
      uniforms.amb.value = scene.environmentIntensity
      night = val('night')
      u.sunCol.value.copy(sun.color).multiplyScalar(1 - wet)
      uniforms.rim.value.copy(u.low.value).multiplyScalar(lerp(0.62, 0.8, night))
      uniforms.night.value = night
      const r = wet
      rainU.a.value = clamp((r - 0.35) / 0.5, 0, 1) * 0.75
      fog.near = lerp(70, 40, r); fog.far = lerp(230, 170, r)
      dir = [lerp(a.dir[0], b.dir[0], t), lerp(a.dir[1], b.dir[1], t), lerp(a.dir[2], b.dir[2], t)]
      u.sunDir.value.set(...dir).normalize()
    },
    follow(x: number, z: number, cam: THREE.Vector3, t: number, still: boolean) {
      sun.target.position.set(Math.round(x / grid) * grid, 0, Math.round(z / grid) * grid)
      sun.position.copy(sun.target.position).add({ x: dir[0], y: dir[1], z: dir[2] } as THREE.Vector3)
      dome.position.copy(cam)
      rain.position.set(cam.x, 0, cam.z)
      rain.visible = rainU.a.value > 0.01 && !still
      rainU.t.value = t
    },
  }
}
