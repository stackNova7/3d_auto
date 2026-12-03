// Bengaluru houses: balconies, window grilles, water tanks, tulsi pots and washing on the roof.
import * as THREE from 'three'
import { pot } from './figures'
import { C, Kit } from './kit'

const WALLS = [C.turmeric, C.kumkum, C.sky, C.pink, C.lime, C.orange, '#f0e3cf', C.violet, C.teal, '#f6c9a0']
const LIT = '#ffd98a'

/** A window with a frame, grille, sill and sunshade, facing local +z at z = 0. */
export function window_(k: Kit, x: number, y: number, z: number, w: number, h: number, trim: string, o: { shade?: string; grille?: boolean; far?: boolean } = {}) {
  k.box(w + 0.26, h + 0.26, 0.1, trim, x, y - 0.13, z, { r: 0 })
  k.box(w, h, 0.14, LIT, x, y, z, { r: 0, glow: true })
  if (o.shade) k.box(w + 0.56, 0.1, 0.6, o.shade, x, y + h + 0.14, z + 0.2, { r: 0, rx: 0.12 })
  if (o.far) return
  k.box(0.07, h, 0.2, trim, x, y, z, { r: 0 }); k.box(w, 0.07, 0.2, trim, x, y + h * 0.62, z, { r: 0 })
  if (o.grille !== false) for (let i = 1; i < 6; i++) k.box(0.025, h * 0.6, 0.19, C.indigo, x - w / 2 + (i * w) / 6, y, z + 0.01, { r: 0 })
  k.box(w + 0.42, 0.1, 0.3, trim, x, y - 0.16, z + 0.08, { r: 0 })
}

/** Railing along x. */
export function railing(k: Kit, x0: number, x1: number, y: number, z: number, color: string, h = 0.7) {
  const n = Math.max(3, Math.round((x1 - x0) / 0.26))
  for (let i = 0; i <= n; i++) k.cyl(0.028, 0.028, h, color, x0 + ((x1 - x0) * i) / n, y, z, { seg: 6 })
  k.box(x1 - x0 + 0.1, 0.07, 0.1, color, (x0 + x1) / 2, y + h, z, { r: 0 })
}

/** Sloping Mangalore tiles over a w by d plan, ridge along x. */
export function tiledRoof(k: Kit, w: number, d: number, y: number, rise: number, over = 0.45, far = false, color = '#c4552f', dark = '#a8442a') {
  const half = d / 2 + over, len = Math.hypot(half, rise), tilt = Math.atan2(rise, half)
  for (const s of [1, -1]) {
    k.box(w + over * 2, 0.14, len, far ? color : dark, 0, y + rise / 2 - 0.04, (s * half) / 2, { rx: s * tilt, r: 0 })
    const cols = Math.round((w + over * 2) / 0.42), rows = Math.round(len / 0.62)
    for (let r = 0; r < rows; r++) {
      const u = (r + 0.5) / rows, yy = y + rise * (1 - u) + 0.09, zz = s * half * u
      k.box(w + over * 2, 0.07, 0.1, dark, 0, yy - 0.02, zz + s * 0.26, { rx: s * tilt, r: 0 })
      if (!far) for (let c = 0; c < cols; c++) k.geo(new THREE.CylinderGeometry(0.17, 0.2, len / rows + 0.06, 5, 1, true, -Math.PI / 2, Math.PI), (r + c) % 5 === 0 ? '#d4693c' : color, -w / 2 - over + (c + 0.5) * ((w + over * 2) / cols), yy - 0.06, zz, { rx: s > 0 ? Math.PI / 2 + tilt : -Math.PI / 2 - tilt, ry: 0 })
    }
  }
  const ridge = new THREE.CylinderGeometry(0.2, 0.2, w + over * 2 + 0.1, 12)
  k.geo(ridge, dark, 0, y + rise + 0.06, 0, { rz: Math.PI / 2 })
  const gable = new THREE.Shape(); gable.moveTo(-d / 2, 0); gable.lineTo(0, rise * (d / 2) / half); gable.lineTo(d / 2, 0); gable.closePath()
  return gable
}

/** The black tank on every roof. */
export function tank(k: Kit, x: number, y: number, z: number, s = 1, far = false) {
  if (far) { k.cyl(0.6 * s, 0.6 * s, 1.1 * s, '#23262f', x, y + 0.4 * s, z, { seg: 8 }); return }
  k.at(x, y, z, 0, () => {
    for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) k.box(0.12, 0.4, 0.12, C.stone, a, 0, b, { r: 0 })
    k.box(1.2, 0.08, 1.2, C.stone, 0, 0.4, 0, { r: 0 })
    k.turned([[0.6, 0, '#23262f'], [0.64, 0.08], [0.6, 0.2], [0.63, 0.28], [0.6, 0.42], [0.63, 0.5], [0.6, 0.64], [0.63, 0.72], [0.58, 0.88], [0.4, 1.02], [0.24, 1.06], [0.24, 1.16], [0, 1.18]], 0, 0.48, 0, { seg: 14 })
    k.tube([[0.5, 0.55, 0.3], [0.75, 0.5, 0.4], [0.76, 0, 0.42]], 0.035, C.white, { steps: 6, sides: 6 })
  }, s)
}

/** Walls only, to cast the shadow. */
export type Level = 'near' | 'far' | 'shade'

export function house(k: Kit, rand: () => number, level: Level) {
  const far = level === 'far'
  const w = 5 + rand() * 2.5, d = 5 + rand() * 2, floors = 1 + Math.floor(rand() * 3), h = floors * 2.5
  const wall = WALLS[Math.floor(rand() * WALLS.length)], trim = rand() < 0.75 ? C.white : '#fff0cf'
  const accent = wall === C.kumkum || wall === C.orange ? C.parrot : C.kumkum
  const tiled = floors < 3 && rand() < 0.42, doorX = -w / 4, balcony = floors > 1 && rand() < 0.75

  if (level === 'shade') { k.box(w, h + (tiled ? 0.8 : 0.6), d, wall, 0, 0, 0, { r: 0 }); k.box(w - 0.2, 2, 0.8, wall, 0, h, tiled ? 0 : -d / 5, { r: 0 }); return }
  k.box(w + 0.5, 0.24, d + 0.5, C.stone, 0, 0, 0, { r: 0.06 })
  k.box(w, h + 0.1, d, wall, 0, 0.1, 0, { r: 0.08 })
  // Corner bands and a painted skirting
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.26, h, 0.26, trim, a * (w / 2 - 0.08), 0.1, b * (d / 2 - 0.08), { r: 0 })
  k.box(w + 0.06, 0.5, d + 0.06, accent, 0, 0.12, 0, { r: 0 })

  for (let f = 0; f < floors; f++) {
    const y = f * 2.5
    if (f < floors - 1 || !tiled) k.box(w + 0.34, 0.2, d + 0.34, trim, 0, y + 2.4, 0, { r: 0 })
    for (const s of [1, -1]) for (const x of [-w / 4, w / 4]) {
      if (f === 0 && s === 1 && x < 0) continue
      const bal = balcony && f > 0 && s === 1 && x > 0
      if (bal) {
        // Balcony with a tall door, railing and pots
        k.box(2.2, 0.16, 1.1, trim, x, y + 0.1, d / 2 + 0.5, { r: 0 })
        if (far) k.box(2, 0.6, 0.06, C.indigo, x, y + 0.3, d / 2 + 0.98, { r: 0 }); else railing(k, x - 1, x + 1, y + 0.26, d / 2 + 0.98, C.indigo)
        for (const e of [-1, 1]) k.box(0.06, 0.07, 0.95, C.indigo, x + e * 1.04, y + 0.96, d / 2 + 0.5, { r: 0 })
        k.box(1.2, 1.95, 0.1, trim, x, y + 0.2, d / 2, { r: 0 }); k.box(0.96, 1.75, 0.14, LIT, x, y + 0.24, d / 2, { r: 0, glow: true }); k.box(0.06, 1.75, 0.2, trim, x, y + 0.24, d / 2, { r: 0 })
        const kind = Math.floor(rand() * 3)
        if (!far) pot(k, x + 0.75, y + 0.26, d / 2 + 0.7, 0.62, kind)
        k.box(1.9, 0.1, 1.1, accent, x, y + 2.26, d / 2 + 0.45, { r: 0, rx: 0.1 })
      } else k.at(x, 0, (s * d) / 2, s > 0 ? 0 : Math.PI, () => window_(k, 0, y + 0.95, 0, 1.0, 1.1, trim, { shade: accent, far }))
    }
    for (const s of [1, -1]) k.at((s * w) / 2, 0, 0, (s * Math.PI) / 2, () => window_(k, 0, y + 0.95, 0, 0.9, 1.05, trim, { shade: accent, far }))
  }
  // Split AC on the side wall
  if (rand() < 0.6) { k.box(0.4, 0.6, 0.86, C.white, w / 2 + 0.24, h - 1.2, -d / 3.2, { r: 0 }); k.torus(0.2, 0.03, C.grey, w / 2 + 0.45, h - 0.9, -d / 3.2, { ry: Math.PI / 2, seg: 16 }) }

  // Door, steps, marigold toran, rangoli
  k.box(1.5, 2.2, 0.12, trim, doorX, 0.2, d / 2 + 0.02, { r: 0 })
  k.box(1.1, 1.9, 0.16, '#7a4526', doorX, 0.24, d / 2 + 0.04, { r: 0 })
  if (!far) {
  for (const a of [-1, 1]) for (const b of [0, 1]) k.box(0.38, 0.7, 0.2, '#8f5430', doorX + a * 0.25, 0.4 + b * 0.84, d / 2 + 0.04, { r: 0 })
  k.ball(0.05, C.brass, doorX + 0.4, 1.15, d / 2 + 0.16, { seg: 8, metal: true })
  k.beads([[doorX - 0.6, 2.2, d / 2 + 0.18], [doorX - 0.3, 2.02, d / 2 + 0.2], [doorX, 2.16, d / 2 + 0.2], [doorX + 0.3, 2.02, d / 2 + 0.2], [doorX + 0.6, 2.2, d / 2 + 0.18]], 0.06, [C.orange, C.turmeric, C.parrot], 15, { seg: 0 })
  k.box(1.7, 0.16, 0.5, C.stone, doorX, 0, d / 2 + 0.5, { r: 0 }); k.box(2, 0.08, 0.5, C.stone, doorX, 0, d / 2 + 0.9, { r: 0 })
  k.box(2, 0.12, 1, accent, doorX, 2.46, d / 2 + 0.4, { r: 0, rx: 0.1 })
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; k.cyl(0.11, 0.11, 0.02, i % 2 ? C.pinkDeep : C.white, doorX + Math.cos(a) * 0.4, 0.015, d / 2 + 1.75 + Math.sin(a) * 0.4, { seg: 10 }) }
  k.cyl(0.17, 0.17, 0.025, C.turmeric, doorX, 0.015, d / 2 + 1.75, { seg: 14 })
  pot(k, doorX + 1.1, 0, d / 2 + 0.6, 0.85, Math.floor(rand() * 3)); if (rand() < 0.6) pot(k, w / 4 + 0.5, 0, d / 2 + 0.6, 0.95, Math.floor(rand() * 3))
  }

  if (tiled) {
    const gable = tiledRoof(k, w, d, h + 0.06, 1.5, 0.45, far)
    for (const s of [-1, 1]) k.extrude(gable, 0.2, wall, s * (w / 2 - 0.1), h + 0.04, 0, { ry: Math.PI / 2, bevel: 0 })
  } else {
    // Parapet, tank, washing line
    for (const s of [-1, 1]) { k.box(w + 0.14, 0.55, 0.22, wall, 0, h + 0.1, s * (d / 2 - 0.08), { r: 0 }); k.box(w + 0.24, 0.1, 0.32, trim, 0, h + 0.62, s * (d / 2 - 0.08), { r: 0 }) }
    for (const s of [-1, 1]) { k.box(0.22, 0.55, d - 0.3, wall, s * (w / 2 - 0.04), h + 0.1, 0, { r: 0 }); k.box(0.32, 0.1, d - 0.2, trim, s * (w / 2 - 0.04), h + 0.62, 0, { r: 0 }) }
    tank(k, w / 4, h + 0.1, -d / 5, 1, far)
    k.box(1.7, 1.7, 1.6, wall, -w / 4, h + 0.1, -d / 5, { r: 0.06 }); k.box(2, 0.16, 1.9, trim, -w / 4, h + 1.8, -d / 5, { r: 0 }); k.box(0.7, 1.3, 0.1, C.indigo, -w / 4, h + 0.1, -d / 5 + 0.8, { r: 0 })
    if (!far && rand() < 0.65) {
      const z = d / 4, y = h + 1.5
      for (const s of [-1, 1]) k.cyl(0.04, 0.04, 1.5, C.grey, s * (w / 2 - 0.5), h + 0.1, z, { seg: 6 })
      k.tube([[-w / 2 + 0.5, y, z], [0, y - 0.1, z], [w / 2 - 0.5, y, z]], 0.012, C.ink, { steps: 8, sides: 4 })
      const cl = [C.kumkum, C.white, C.sky, C.turmeric, C.pink, C.parrot]
      for (let i = 0; i < 5; i++) { const x = -w / 2 + 1 + i * ((w - 2) / 4), hh = 0.5 + rand() * 0.4; k.box(0.5, hh, 0.04, cl[Math.floor(rand() * cl.length)], x, y - 0.06 - hh, z, { r: 0 }) }
    }
  }
}
