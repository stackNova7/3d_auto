import { create } from 'zustand'
import type { PlaceId } from './content'

/** tour: scroll drives. drive: the visitor drives. ride: the auto drives itself. parked: at a place. */
export type Mode = 'tour' | 'drive' | 'ride' | 'parked'

interface State {
  ready: boolean
  mode: Mode
  /** At the very top of the tour. */
  top: boolean
  /** Place the auto is riding to or parked at. */
  place: PlaceId | null
  /** Stop the auto is standing in while driving by hand. */
  near: PlaceId | null
  /** Building under the mouse. */
  hover: PlaceId | null
  visited: PlaceId[]
  night: boolean
  sound: boolean
  listOpen: boolean
  /** True once the driver has used the keys, so the hint can go. */
  drove: boolean
  set: (s: Partial<State>) => void
}

export const useApp = create<State>((set) => ({
  ready: false,
  mode: 'tour',
  top: true,
  place: null,
  near: null,
  hover: null,
  visited: [],
  night: false,
  sound: false,
  listOpen: false,
  drove: false,
  set,
}))

/** Fare so far, read every frame without re-rendering React. */
export const meter = { km: 0, trip: 0 }
export const fare = (km: number) => 36 + Math.max(0, km - 2) * 18

/** Commands the interface gives the world. Filled in when the world starts. */
export const drive = {
  /** Take the wheel. */
  start: () => {},
  /** Back to the scroll tour. */
  tour: () => {},
  /** Jump without travelling, after a long scroll. */
  cut: () => {},
  rideTo: (_id: PlaceId) => {},
  skip: () => {},
  getOff: () => {},
  leave: () => {},
  honk: () => {},
  stick: { x: 0, y: 0, on: false },
}
