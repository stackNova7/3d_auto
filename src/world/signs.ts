// Painted signboards. Text is drawn on a canvas with the site's own typeface.
import * as THREE from 'three'
import { C } from './kit'

export const LATIN = '"Anek"'
export const KANNADA = '"Anek Kn"'

/** While a building is run through a second time for its shadow, no signs are painted. */
export const quiet = { on: false }

/** Signs brighten at night. */
export const signMaterials: THREE.MeshStandardMaterial[] = []

export async function loadSignFonts() {
  await Promise.all([
    document.fonts.load(`800 60px ${LATIN}`, 'Deepak ₹'),
    document.fonts.load(`600 60px ${LATIN}`, 'Deepak'),
    document.fonts.load(`700 60px ${KANNADA}`, 'ಬೆಂಗಳೂರು'),
  ]).catch(() => undefined)
}

interface SignOpt {
  bg?: string | null
  fg?: string
  border?: string
  sub?: string
  font?: string
  subFont?: string
  /** Share of height for the first line when there is a second. */
  split?: number
  weight?: number
  radius?: number
  doubleSided?: boolean
  px?: number
}

export function sign(text: string, w: number, h: number, o: SignOpt = {}) {
  const px = o.px ?? 96
  const cv = document.createElement('canvas')
  cv.width = Math.round(w * px); cv.height = Math.round(h * px)
  const g = cv.getContext('2d')!
  const W = cv.width, H = cv.height
  const bg = o.bg === undefined ? C.indigo : o.bg
  if (bg) {
    g.fillStyle = bg
    g.beginPath(); g.roundRect(0, 0, W, H, (o.radius ?? 0.12) * px); g.fill()
    if (o.border) {
      g.strokeStyle = o.border; g.lineWidth = 0.07 * px
      const i = 0.11 * px
      g.beginPath(); g.roundRect(i, i, W - i * 2, H - i * 2, Math.max(0, (o.radius ?? 0.12) * px - i / 2)); g.stroke()
    }
  }
  g.fillStyle = o.fg ?? C.white
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  const line = (t: string, font: string, weight: number, cy: number, maxH: number) => {
    let size = maxH
    const set = () => { g.font = `${weight} ${size}px ${font}, ${LATIN}, sans-serif` }
    set()
    const maxW = W - 0.36 * px
    const mw = g.measureText(t).width
    if (mw > maxW) { size *= maxW / mw; set() }
    const m = g.measureText(t)
    g.fillText(t, W / 2, cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
  }
  if (o.sub) {
    const s = o.split ?? 0.6
    line(text, LATIN, o.weight ?? 800, H * s * 0.56, H * s * 0.74)
    line(o.sub, o.subFont ?? LATIN, 600, H * (s + (1 - s) * 0.4), H * (1 - s) * 0.66)
  } else line(text, o.font ?? LATIN, o.weight ?? 800, H / 2, H * 0.62)

  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const mat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.5, transparent: true, alphaTest: bg ? 0.4 : 0.05, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.1,
    envMapIntensity: 0.3,
  })
  signMaterials.push(mat)
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
}

/** A sign placed at a point, facing local +z turned by ry. */
export function signAt(parent: THREE.Object3D, text: string, w: number, h: number, pos: [number, number, number], o: SignOpt & { ry?: number; rx?: number } = {}) {
  if (quiet.on) return new THREE.Mesh()
  const m = sign(text, w, h, o)
  m.position.set(...pos)
  m.rotation.set(o.rx ?? 0, o.ry ?? 0, 0, 'YXZ')
  m.updateMatrix(); m.matrixAutoUpdate = false
  parent.add(m)
  if (o.doubleSided) {
    // A second face, so the back never reads mirrored.
    const back = new THREE.Mesh(m.geometry, m.material)
    back.position.copy(m.position)
    back.rotation.set(0, (o.ry ?? 0) + Math.PI, 0)
    back.position.x -= Math.sin(o.ry ?? 0) * 0.18; back.position.z -= Math.cos(o.ry ?? 0) * 0.18
    parent.add(back)
  }
  return m
}
