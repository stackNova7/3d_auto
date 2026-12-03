// The scroll tour: one continuous trip past every stop, in the order of PLACES.
// Page scroll decides how far along the trip the auto is.
import * as THREE from 'three'
import { PLACES } from '../content'
import { clamp } from './kit'
import { SPOTS } from './layout'
import { route } from './roads'

export interface Tour {
  total: number
  /** Distance along the trip at which each stop lies. */
  stops: number[]
  at(s: number): { x: number; z: number; tan: THREE.Vector3 }
}

export function buildTour(x: number, z: number, heading: number): Tour {
  const legs: { curve: THREE.CatmullRomCurve3; len: number; from: number }[] = []
  const stops: number[] = []
  let total = 0
  for (const p of PLACES) {
    const curve = new THREE.CatmullRomCurve3(route([x, z], SPOTS[p.id], heading), false, 'centripetal')
    curve.arcLengthDivisions = 500
    const len = curve.getLength()
    legs.push({ curve, len, from: total })
    total += len
    stops.push(total)
    const end = curve.getPoint(1), tan = curve.getTangent(1)
    x = end.x; z = end.z; heading = Math.atan2(tan.x, tan.z)
  }
  return {
    total, stops,
    at(s) {
      s = clamp(s, 0, total)
      let i = 0
      while (i < legs.length - 1 && s > legs[i].from + legs[i].len) i++
      const u = clamp((s - legs[i].from) / legs[i].len, 0, 1)
      const p = legs[i].curve.getPointAt(u)
      return { x: p.x, z: p.z, tan: legs[i].curve.getTangentAt(u) }
    },
  }
}

/** Reads the cards on the page and turns scroll into a place on the trip. */
export class ScrollMap {
  private cards: { arrive: number; depart: number }[] = []
  private ro: ResizeObserver

  constructor() {
    this.ro = new ResizeObserver(() => this.measure())
    const flow = document.querySelector('.flow')
    if (flow) this.ro.observe(flow)
    this.measure()
  }

  measure() {
    const vh = window.innerHeight
    this.cards = [...document.querySelectorAll<HTMLElement>('[data-stop]')].map((el) => {
      const r = el.getBoundingClientRect(), top = r.top + window.scrollY
      return { arrive: top - vh * 0.8, depart: top + r.height - vh * 0.28 }
    })
  }

  dispose() { this.ro.disconnect() }

  /** f runs from -1 at the start, through 0 at the first stop, to the last stop. */
  read(y: number) {
    const c = this.cards
    if (!c.length) return { f: -1, stop: -1 }
    const start = window.innerHeight * 0.12
    if (y <= start) return { f: -1, stop: -1 }
    for (let i = 0; i < c.length; i++) {
      const from = i ? c[i - 1].depart : start
      if (y < c[i].arrive) {
        const u = clamp((y - from) / Math.max(1, c[i].arrive - from), 0, 1)
        return { f: i - 1 + u, stop: -1 }
      }
      if (y <= c[i].depart || i === c.length - 1) return { f: i, stop: i }
    }
    return { f: c.length - 1, stop: c.length - 1 }
  }
}

/** Distance along the trip for a fractional stop number. */
export function distanceAt(t: Tour, f: number) {
  if (f <= -1) return 0
  const i = Math.floor(f), u = f - i
  const a = i < 0 ? 0 : t.stops[i], b = t.stops[Math.min(i + 1, t.stops.length - 1)]
  // Pull away gently and brake gently.
  const e = u * u * (3 - 2 * u)
  return a + (b - a) * (u * 0.45 + e * 0.55)
}
