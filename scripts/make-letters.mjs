// Turns the letters of the name into outlines the 3D scene can extrude.
// Run `npm run letters` after changing TEXT.
import { readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'

const TEXT = 'DEEPAK KUMAR'
const file = 'node_modules/@fontsource/anek-kannada/files/anek-kannada-latin-800-normal.woff'
const buf = readFileSync(file)
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
const k = 1 / font.unitsPerEm
const n = (v) => Math.round(v * k * 1000) / 1000
const glyphs = {}
for (const ch of new Set(TEXT.replace(/\s/g, ''))) {
  const g = font.charToGlyph(ch)
  const path = g.getPath(0, 0, font.unitsPerEm)
  glyphs[ch] = {
    w: n(g.advanceWidth),
    d: path.commands.map((c) =>
      c.type === 'Z' ? ['Z'] :
      c.type === 'Q' ? ['Q', n(c.x1), n(-c.y1), n(c.x), n(-c.y)] :
      c.type === 'C' ? ['C', n(c.x1), n(-c.y1), n(c.x2), n(-c.y2), n(c.x), n(-c.y)] :
      [c.type, n(c.x), n(-c.y)]),
  }
}
writeFileSync('src/world/letters.json', JSON.stringify(glyphs))
console.log('letters:', Object.keys(glyphs).join(''))
