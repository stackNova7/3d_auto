// Where everything stands. x runs east, z runs south.
import type { PlaceId } from '../content'

export const RING = { hx: 48, hz: 36, r: 10 }
export const ROUND = 14 // roundabout centre line
export const HALF = 4 // half a road
export const PAVE = 2.4
export const BOARD = { hx: 98, hz: 80 }

export interface Spot {
  stop: [number, number]
  origin: [number, number]
  /** Turn of the building. Its front is local +z. */
  ry: number
  /** Solid boxes in building space: [cx, cz, width, depth]. */
  solids: [number, number, number, number][]
  /** Parked camera, in building space. */
  cam: [number, number, number]
  look: [number, number, number]
  /** How much further back a phone stands. */
  tall?: number
  /** More points the camera must see, in building space. */
  clear?: [number, number][]
  /** Clickable volume: [width, height, depth]. */
  hit: [number, number, number]
}

export const SPOTS: Record<PlaceId, Spot> = {
  bmsit: {
    stop: [9, -36], origin: [0, -55], ry: 0,
    solids: [[0, 0, 24, 9], [0, 10.5, 13.8, 1.4]],
    cam: [7.5, 8.6, 36], look: [0.6, 3.6, 0], hit: [24, 10, 9],
  },
  foodwise: {
    stop: [-27, 0], origin: [-27, 12.5], ry: Math.PI,
    solids: [[0, -0.5, 11, 6.4]],
    cam: [4, 7.4, 24], look: [0, 3.2, 0], hit: [11, 8, 7],
  },
  leaf: {
    stop: [-24, -36], origin: [-24, -20], ry: Math.PI,
    solids: [[0, 0, 18, 8.4], [0, 7.2, 5, 1.6]],
    cam: [2, 7.4, 33], look: [0, 2.7, 1], hit: [18, 8, 10], clear: [[-6, 6.6], [6, 6.6]],
  },
  uptime: {
    stop: [26, -36], origin: [26, -23], ry: Math.PI,
    solids: [[0, 0, 11, 6]],
    cam: [3.5, 8, 32], look: [0.4, 5, 0], hit: [11, 14, 6], tall: 1.1,
  },
  teamflow: {
    stop: [28, 0], origin: [28, -12], ry: 0,
    solids: [[0, -0.5, 14, 7]],
    cam: [3.4, 7.2, 28.5], look: [0, 3.8, 0], hit: [14, 9, 7],
  },
  spendx: {
    stop: [0, 27], origin: [15, 24.5], ry: -Math.PI / 2,
    solids: [[0, 0, 6.4, 6.4]],
    cam: [-0.5, 6.4, 28], look: [0.4, 2.6, 0], hit: [7, 8, 7],
  },
  garage: {
    stop: [-48, 18], origin: [-34, 19], ry: -Math.PI / 2,
    solids: [[0, -2.2, 11, 5.2]],
    cam: [3, 6, 26], look: [0, 2.5, 0], hit: [11, 6, 8],
  },
  post: {
    stop: [28, 36], origin: [28, 23], ry: 0,
    solids: [[-3.4, -0.6, 7.6, 5.4], [4.6, 1.4, 3.6, 3.6]],
    cam: [2, 5.4, 22], look: [0.6, 3.2, 0], hit: [13, 8, 7], tall: 1.5,
  },
}

/** Building space to world space. */
export function toWorld(s: Spot, x: number, z: number): [number, number] {
  const c = Math.cos(s.ry), n = Math.sin(s.ry)
  return [s.origin[0] + x * c + z * n, s.origin[1] - x * n + z * c]
}

export const LAKE = { x: 73, z: 8, rx: 15, rz: 20 }
export const METRO_X = -68
export const GOPURAM = { x: 25, z: -64.5 }
/** Bus bay on the south road. */
export const BAY = { x: -24, z: 42 }
const LANDMARKS = [{ ...GOPURAM, r: 10 }, { x: BAY.x, z: BAY.z + 2, r: 8 }, { x: -17, z: 12, r: 4 }, { x: 21, z: 8.6, r: 2.6 }, { x: -40, z: -42.8, r: 2.4 }, { x: -53.8, z: -3, r: 2.6 }]
export const inLandmark = (x: number, z: number, pad = 0) => LANDMARKS.some((l) => Math.hypot(l.x - x, l.z - z) < l.r + pad)

/** Distance from a point to the nearest road centre line. */
export function roadDist(x: number, z: number) {
  const qx = Math.abs(x) - (RING.hx - RING.r), qz = Math.abs(z) - (RING.hz - RING.r)
  const ring = Math.abs(Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - RING.r)
  const round = Math.abs(Math.hypot(x, z) - ROUND)
  const seg = (along: number, across: number, a: number, b: number) =>
    Math.hypot(across, along < a ? a - along : along > b ? along - b : 0)
  const ns = seg(Math.abs(z), x, ROUND, RING.hz)
  const ew = seg(Math.abs(x), z, ROUND, RING.hx)
  return Math.min(ring, round, ns, ew)
}

/** True when a point would block the view of a parked camera. */
export function inView(x: number, z: number, pad = 4.5) {
  // The opening shot of the name.
  if (Math.abs(x + 5.5) < 13 && z > 14 && z < 46) return true
  if (Math.abs(x + 2) < 5 + pad && z >= 46 && z < 60) return true
  for (const s of Object.values(SPOTS)) {
    // Phones stand further back, so start from there.
    const [ax, az] = toWorld(s, s.cam[0], s.cam[2] * (s.tall ?? 1.25))
    if (Math.hypot(x - ax, z - az) < pad * 2.9 || Math.hypot(x - toWorld(s, s.cam[0], s.cam[2])[0], z - toWorld(s, s.cam[0], s.cam[2])[1]) < pad * 2.9) return true
    const sees = ([bx, bz]: [number, number], wide: number) => {
      const dx = bx - ax, dz = bz - az
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
      return Math.hypot(x - ax - dx * t, z - az - dz * t) < pad * (0.5 + t * 0.5) + t * wide
    }
    if (sees(toWorld(s, s.look[0], s.look[2]), 4.5) || sees(s.stop, 1) || s.clear?.some(([cx, cz]) => sees(toWorld(s, cx, cz), 0))) return true
  }
  return false
}

/** True when a point is on top of a building or its yard. */
export function inPlace(x: number, z: number, pad = 1.5) {
  for (const s of Object.values(SPOTS)) {
    const c = Math.cos(-s.ry), n = Math.sin(-s.ry)
    const dx = x - s.origin[0], dz = z - s.origin[1]
    const lx = dx * c + dz * n, lz = -dx * n + dz * c
    if (Math.abs(lx) < s.hit[0] / 2 + pad && Math.abs(lz) < s.hit[2] / 2 + pad) return true
  }
  return ((x - LAKE.x) / (LAKE.rx + 3)) ** 2 + ((z - LAKE.z) / (LAKE.rz + 3)) ** 2 < 1
}
