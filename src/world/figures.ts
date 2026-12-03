// Channapatna peg people and the animals that share the pavement with them.
import { C, Kit, type V3 } from './kit'

export type Kind = 'woman' | 'man' | 'peta' | 'student' | 'girl'

const HAIR = '#17131f'

/** A painted head, facing local +z, resting on y. */
export function head(k: Kit, y: number, kind: Kind, accent: string, r = 0.26, skin: string = C.skin) {
  const eye = r * 0.36, cy = y + r * 0.95
  k.ball(r, skin, 0, cy, 0, { seg: 18, s: [1, 1.04, 0.98] })
  for (const s of [-1, 1]) {
    k.ball(r * 0.17, skin, s * r * 0.98, cy - r * 0.04, 0, { seg: 10, s: [0.6, 1, 0.8] })
    k.ball(r * 0.155, '#fffaf2', s * eye, cy + r * 0.04, r * 0.87, { seg: 8, s: [1, 1.15, 0.5] })
    k.ball(r * 0.1, C.ink, s * eye, cy + r * 0.03, r * 0.945, { seg: 8, s: [1, 1.25, 0.5] })
    k.ball(r * 0.035, C.white, s * eye + r * 0.04, cy + r * 0.1, r * 0.99, { seg: 6 })
    k.box(r * 0.34, r * 0.07, r * 0.08, HAIR, s * eye, cy + r * 0.28, r * 0.86, { r: 0.01, rz: -s * 0.16, rx: -0.25 })
    k.ball(r * 0.14, '#df8468', s * r * 0.56, cy - r * 0.24, r * 0.79, { seg: 10, s: [1, 0.7, 0.3] })
  }
  k.ball(r * 0.11, skin, 0, cy - r * 0.1, r * 0.98, { seg: 10 })
  // Smile
  k.torus(r * 0.24, r * 0.035, '#8e2f2b', 0, cy - r * 0.2, r * 0.9, { rx: 0.22, rz: Math.PI * 1.2, arc: Math.PI * 0.6, seg: 12 })

  if (kind === 'peta') {
    // A Mysore peta: wound cloth with a gold edge.
    for (let i = 0; i < 4; i++) k.torus(r * (0.94 - i * 0.12), r * 0.2, i % 2 ? '#fff4da' : accent, 0, cy + r * (0.5 + i * 0.17), -r * 0.05, { rx: Math.PI / 2 + (i % 2 ? 0.14 : -0.12), seg: 22 })
    k.ball(r * 0.62, accent, 0, cy + r * 0.86, -r * 0.05, { seg: 14, s: [1, 0.6, 1] })
    k.ball(r * 0.13, C.brass, 0, cy + r * 0.62, r * 0.98, { seg: 10, metal: true })
    k.box(r * 0.4, r * 1.2, r * 0.1, '#fff4da', r * 0.2, cy - r * 0.6, -r * 0.98, { r: 0.02, rz: 0.1 })
  } else {
    k.ball(r * 1.07, HAIR, 0, cy + r * 0.2, -r * 0.2, { seg: 16, s: [1, 0.96, 0.98] })
    if (kind !== 'woman') k.ball(r * 0.5, HAIR, r * 0.2, cy + r * 0.92, r * 0.3, { seg: 14, s: [1.3, 0.6, 0.9] })
  }
  if (kind === 'man' || kind === 'peta') for (const s of [-1, 1]) k.ball(r * 0.17, HAIR, s * r * 0.17, cy - r * 0.235, r * 0.93, { seg: 10, s: [1.2, 0.5, 0.5], rz: s * 0.3 })
  if (kind === 'woman' || kind === 'girl') {
    k.ball(r * 0.065, C.kumkum, 0, cy + r * 0.36, r * 0.94, { seg: 8 })
    for (const s of [-1, 1]) k.ball(r * 0.09, C.brass, s * r * 1.04, cy - r * 0.28, 0.01, { seg: 8, metal: true })
  }
  if (kind === 'woman') {
    k.ball(r * 0.5, HAIR, 0, cy + r * 0.1, -r * 1.26, { seg: 16 })
    // A string of jasmine round the bun.
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2; k.ball(r * 0.13, '#fffdf4', Math.cos(a) * r * 0.52, cy + r * 0.1 + Math.sin(a) * r * 0.52, -r * 1.16, { seg: 6 }) }
  }
  if (kind === 'girl') for (const s of [-1, 1]) {
    k.tube([[s * r * 0.85, cy + r * 0.2, -r * 0.4], [s * r * 1.15, cy - r * 0.4, -r * 0.4], [s * r * 1.05, cy - r * 1.15, -r * 0.25]], r * 0.17, HAIR, { steps: 10 })
    k.ball(r * 0.2, accent, s * r * 1.05, cy - r * 1.15, -r * 0.25, { seg: 8 })
  }
  if (kind === 'student') {
    for (const s of [-1, 1]) k.torus(r * 0.23, r * 0.035, C.ink, s * eye, cy + r * 0.03, r * 1.0, { seg: 16 })
    k.box(r * 0.26, r * 0.05, r * 0.05, C.ink, 0, cy + r * 0.03, r * 1.04, { r: 0.005 })
  }
}

const KINDS: Kind[] = ['woman', 'man', 'student', 'peta', 'girl']

/** Peg doll in a chosen dress, facing +z unless turned. */
export function doll(k: Kit, x: number, z: number, dress: string, band: string, y = 0, s = 1, kind?: Kind, ry = 0) {
  const who = kind ?? KINDS[Math.abs(Math.round(x * 7.3 + z * 3.1)) % KINDS.length]
  k.at(x, y, z, ry, () => {
    const skirt = who === 'woman' || who === 'girl'
    k.turned([[0.27, 0, C.wood], [0.36, 0.015], [0.375, 0.07]], 0, 0, 0, { seg: 26 })
    if (skirt) {
      k.turned([[0.375, 0.07, band], [0.4, 0.12], [0.395, 0.24], [0.395, 0.24, C.brass], [0.39, 0.27], [0.39, 0.27, dress], [0.355, 0.48], [0.275, 0.72], [0.25, 0.8], [0.265, 0.92], [0.24, 1.05], [0.15, 1.12]], 0, 0, 0, { seg: 18, smooth: 3 })
      // The end of the sari goes over the shoulder.
      k.tube([[-0.26, 0.66, 0.14], [-0.02, 0.82, 0.285], [0.2, 1.02, 0.16], [0.2, 1.06, -0.1], [0.2, 0.8, -0.28], [0.2, 0.5, -0.36]], 0.062, band, { steps: 18, sides: 6 })
    } else {
      k.turned([[0.375, 0.07, band], [0.385, 0.2], [0.36, 0.46], [0.36, 0.46, C.ink], [0.355, 0.51], [0.355, 0.51, dress], [0.34, 0.74], [0.275, 1.0], [0.16, 1.11]], 0, 0, 0, { seg: 18, smooth: 3 })
      for (let i = 0; i < 3; i++) k.ball(0.022, C.white, 0, 0.64 + i * 0.13, 0.35 - i * 0.025, { seg: 6 })
    }
    // Arms
    for (const a of [-1, 1]) {
      k.tube([[a * 0.25, 0.98, 0], [a * 0.375, 0.8, 0.05], [a * 0.36, 0.6, 0.14]], 0.072, dress, { steps: 7, sides: 8 })
      k.ball(0.074, C.skin, a * 0.355, 0.55, 0.155, { seg: 10 })
    }
    if (who === 'student') {
      k.box(0.42, 0.5, 0.2, band, 0, 0.55, -0.4, { r: 0.09 })
      k.box(0.28, 0.18, 0.06, dress, 0, 0.6, -0.51, { r: 0.03 })
      for (const a of [-1, 1]) k.tube([[a * 0.15, 1.04, -0.14], [a * 0.19, 1.0, 0.16], [a * 0.21, 0.74, 0.28]], 0.026, band, { steps: 10 })
    }
    k.turned([[0.15, 1.1, C.skin], [0.1, 1.15], [0.11, 1.2]], 0, 0, 0, { seg: 14 })
    k.torus(0.15, 0.024, skirt ? C.brass : band, 0, 1.115, 0, { rx: Math.PI / 2, seg: 20, metal: skirt })
    head(k, 1.14, who, band)
  }, s)
}

/** A resting cow, the true owner of the road. */
export function cow(k: Kit, x: number, z: number, ry: number) {
  k.at(x, 0, z, ry, () => {
    const coat = '#f4ead9', patch = '#b97f4a'
    k.loft([oval3(-1.15, 0.2, 0.5, 0.9), oval3(-1.0, 0.5, 0.2, 1.15), oval3(-0.4, 0.66, 0.08, 1.2), oval3(0.3, 0.62, 0.08, 1.2), oval3(0.62, 0.48, 0.2, 1.42), oval3(0.9, 0.34, 0.5, 1.5), oval3(1.08, 0.2, 0.9, 1.5)], coat)
    k.ball(0.42, coat, 0.42, 1.2, 0, { s: [1, 0.8, 0.7] }) // hump
    for (const [a, b, c, s] of [[-0.6, 0.95, 0.45, 0.34], [0.1, 0.75, -0.58, 0.3], [-0.2, 1.12, -0.2, 0.28]]) k.ball(s, patch, a, b, c, { s: [1.2, 0.5, 0.5], seg: 14 })
    k.loft([oval3(0.86, 0.22, 1.0, 1.6), oval3(1.16, 0.28, 1.06, 1.66), oval3(1.5, 0.2, 1.0, 1.44), oval3(1.72, 0.18, 0.98, 1.28)], coat)
    k.loft([oval3(1.6, 0.18, 0.98, 1.3), oval3(1.78, 0.2, 0.98, 1.26), oval3(1.84, 0.12, 1.04, 1.2)], '#e2a58f')
    for (const s of [-1, 1]) {
      k.ball(0.055, C.ink, 1.36, 1.46, s * 0.22, { seg: 10 })
      k.ball(0.17, coat, 1.02, 1.5, s * 0.36, { s: [0.6, 0.5, 1.2], seg: 12 })
      k.tube([[1.06, 1.62, s * 0.14], [1.04, 1.84, s * 0.28], [1.14, 2.02, s * 0.24]], 0.05, s > 0 ? C.kumkum : C.parrot, { steps: 12 })
      k.ball(0.07, C.brass, 1.14, 2.03, s * 0.24, { seg: 10, metal: true })
      k.box(0.8, 0.2, 0.22, coat, 0.5, 0.02, s * 0.6, { r: 0.1 }); k.box(0.2, 0.16, 0.22, C.bark, 0.94, 0.02, s * 0.6, { r: 0.06 })
      k.box(0.7, 0.24, 0.26, coat, -0.6, 0.02, s * 0.66, { r: 0.1 })
    }
    k.beads([[0.82, 1.44, 0.32], [0.98, 0.94, 0.34], [1.06, 0.8, 0], [0.98, 0.94, -0.34], [0.82, 1.44, -0.32]], 0.08, [C.orange, C.turmeric], 15)
    k.tube([[-1.12, 0.84, 0], [-1.34, 0.66, 0.1], [-1.3, 0.24, 0.3], [-1.0, 0.08, 0.62]], 0.045, coat); k.ball(0.11, HAIR, -0.96, 0.08, 0.66, { seg: 10 })
  })
}

const oval3 = (x: number, hw: number, y0: number, y1: number): V3[] => Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2
  return [x, (y0 + y1) / 2 + Math.sin(a) * (y1 - y0) / 2, Math.cos(a) * hw]
})

/** A street dog, sitting. */
export function dog(k: Kit, x: number, z: number, ry: number, coat = '#c88f52') {
  k.at(x, 0, z, ry, () => {
    k.turned([[0.24, 0, coat], [0.28, 0.14], [0.24, 0.4], [0.17, 0.62], [0.14, 0.72]], 0, 0, -0.06, { smooth: 4, seg: 18 })
    for (const s of [-1, 1]) {
      k.tube([[s * 0.12, 0.52, 0.06], [s * 0.13, 0.28, 0.17], [s * 0.13, 0.04, 0.2]], 0.06, coat); k.ball(0.08, '#f7ead6', s * 0.13, 0.05, 0.23, { seg: 10, s: [1, 0.7, 1.2] })
      k.ball(0.14, coat, s * 0.2, 0.12, -0.04, { s: [0.8, 0.9, 1.3], seg: 12 })
      k.ball(0.09, '#8a5a38', s * 0.15, 0.98, -0.02, { s: [0.5, 1.2, 0.8], rz: s * 0.5, seg: 10 })
      k.ball(0.03, C.ink, s * 0.08, 0.9, 0.17, { seg: 8 })
    }
    k.ball(0.2, coat, 0, 0.86, 0.02); k.ball(0.11, '#f7ead6', 0, 0.8, 0.18, { s: [0.9, 0.75, 1.2], seg: 12 }); k.ball(0.04, C.ink, 0, 0.84, 0.31, { seg: 8 })
    k.torus(0.15, 0.03, C.kumkum, 0, 0.69, -0.02, { rx: Math.PI / 2 + 0.2, seg: 18 })
    k.tube([[0, 0.12, -0.3], [0.06, 0.3, -0.46], [0.02, 0.52, -0.42]], 0.045, coat)
  })
}

/** A cart of tender coconuts under an umbrella. */
export function coconutCart(k: Kit, x: number, z: number, ry: number) {
  k.at(x, 0, z, ry, () => {
    k.box(2.6, 0.16, 1.4, C.woodDark, 0, 0.82, 0, { r: 0.05 })
    for (const s of [-1, 1]) {
      k.box(2.6, 0.3, 0.08, s > 0 ? C.blue : C.parrot, 0, 0.92, s * 0.68, { r: 0.03 }); k.box(0.08, 0.3, 1.4, C.turmeric, s * 1.28, 0.92, 0, { r: 0.03 })
      for (const zz of [-0.74, 0.74]) {
        k.torus(0.42, 0.05, C.ink, s * 0.8, 0.46, zz, { seg: 26 }); k.ball(0.09, C.turmeric, s * 0.8, 0.46, zz, { seg: 10 })
        for (let i = 0; i < 6; i++) k.box(0.04, 0.8, 0.03, C.kumkum, s * 0.8, 0.06, zz, { rz: (i / 6) * Math.PI, r: 0.01 })
      }
    }
    const nut = (a: number, b: number, c: number, i: number) => {
      k.turned([[0, 0, '#5d9a3e'], [0.14, 0.03], [0.24, 0.2], [0.2, 0.4], [0.08, 0.5], [0, 0.51]], a, b, c, { seg: 14, smooth: 3, top: i % 3 ? '#8cc152' : '#b6c84e', rx: (i % 5) * 0.2 - 0.4, rz: (i % 3) * 0.3 - 0.3 })
    }
    let i = 0
    for (let a = 0; a < 5; a++) for (let c = 0; c < 3; c++) nut(-1 + a * 0.5, 0.96, -0.42 + c * 0.42, i++)
    for (let a = 0; a < 4; a++) for (let c = 0; c < 2; c++) nut(-0.76 + a * 0.5, 1.3, -0.2 + c * 0.42, i++)
    for (let a = 0; a < 2; a++) nut(-0.24 + a * 0.5, 1.6, 0, i++)
    k.tube([[-1.3, 0.84, 0.5], [-2, 0.9, 0.4]], 0.045, C.bark); k.tube([[-1.3, 0.84, -0.5], [-2, 0.9, -0.4]], 0.045, C.bark)
    // Umbrella
    k.cyl(0.035, 0.035, 2.5, C.steel, 1.1, 0.8, 0, { metal: true })
    for (let s = 0; s < 10; s++) {
      const a0 = (s / 10) * Math.PI * 2, a1 = ((s + 1) / 10) * Math.PI * 2
      k.sheet((u, v) => {
        const a = a0 + (a1 - a0) * v, r = u * 1.7, sag = Math.sin(v * Math.PI) * 0.07 * u
        return [1.1 + Math.cos(a) * r, 3.55 - u * u * 0.8 + sag, Math.sin(a) * r]
      }, 6, 4, 0.03, s % 2 ? C.white : C.kumkum)
    }
    k.ball(0.07, C.turmeric, 1.1, 3.6, 0, { seg: 10 })
  })
}

/** Flower seller's basket and garlands on a frame. */
export function flowerStall(k: Kit, x: number, z: number, ry: number) {
  k.at(x, 0, z, ry, () => {
    for (const s of [-1, 1]) k.cyl(0.05, 0.06, 2.3, C.bark, s * 1.2, 0, -0.3)
    k.tube([[-1.4, 2.25, -0.3], [1.4, 2.25, -0.3]], 0.045, C.bark)
    const g = [[C.orange, C.turmeric], ['#fffdf4', '#fffdf4', C.parrot], [C.pinkDeep, C.rose], [C.turmeric, '#fff0b0'], [C.kumkum, C.orange]]
    g.forEach((cols, i) => {
      const a = -1 + i * 0.5
      k.beads([[a - 0.14, 2.2, -0.28], [a - 0.16, 1.5, -0.2], [a, 1.2 - (i % 2) * 0.14, -0.18], [a + 0.16, 1.5, -0.2], [a + 0.14, 2.2, -0.28]], 0.07, cols, 22)
    })
    k.box(2.4, 0.5, 0.9, C.blue, 0, 0, 0.3, { r: 0.08 }); k.box(2.5, 0.08, 1, C.turmeric, 0, 0.5, 0.3, { r: 0.03 })
    const heap = [[C.orange, C.turmeric], [C.pinkDeep, C.pink], ['#fffdf4', '#f4efd8']]
    heap.forEach(([a, b], i) => {
      const cx = -0.8 + i * 0.8
      k.turned([[0.24, 0, C.woodDark], [0.36, 0.14], [0.38, 0.2], [0.3, 0.2]], cx, 0.56, 0.3, { seg: 18 })
      for (let j = 0; j < 16; j++) { const t = j * 2.4, r = 0.28 * Math.sqrt(j / 16); k.ball(0.085, j % 2 ? a : b, cx + Math.cos(t) * r, 0.86 - r * 0.3, 0.3 + Math.sin(t) * r, { seg: 7 }) }
    })
  })
}

/** A potted plant, or a tulsi on its painted stand. */
export function pot(k: Kit, x: number, y: number, z: number, s = 1, kind = 0) {
  k.at(x, y, z, kind, () => {
    k.turned([[0.16, 0, '#b5623c'], [0.24, 0.22], [0.27, 0.34], [0.3, 0.35], [0.3, 0.42], [0.25, 0.42], [0.24, 0.36], [0, 0.36]], 0, 0, 0, { seg: 18 })
    if (kind % 3 === 0) for (let i = 0; i < 7; i++) { const a = i * 0.9; k.ball(0.13, C.parrot, Math.cos(a) * 0.15, 0.6 + (i % 3) * 0.13, Math.sin(a) * 0.15, { seg: 9, s: [1, 1.4, 0.5], ry: a, rz: 0.5, top: C.lime }) }
    else if (kind % 3 === 1) { k.clump(0.3, '#23774a', C.leaf, 0, 0.66, 0, { detail: 2, seed: x }); for (let i = 0; i < 6; i++) k.ball(0.06, i % 2 ? C.pinkDeep : C.rose, Math.cos(i) * 0.25, 0.7 + (i % 3) * 0.09, Math.sin(i) * 0.25, { seg: 7 }) }
    else for (let i = 0; i < 6; i++) { const a = i * 1.05; k.tube([[0, 0.4, 0], [Math.cos(a) * 0.12, 0.8, Math.sin(a) * 0.12], [Math.cos(a) * 0.42, 0.9, Math.sin(a) * 0.42]], 0.045, i % 2 ? C.leaf : C.parrot, { steps: 8, sides: 5 }) }
  }, s)
}
