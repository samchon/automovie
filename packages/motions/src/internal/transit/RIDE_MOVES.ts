import type { IRideMove } from "./IRideMove";

/** How a standing passenger answers three kinds of ride. The numbers are authored choices. */
export const RIDE_MOVES = {
  /** Two small swings on an even stretch. */
  smooth: [
    { name: "drift", seconds: { rise: 0.9, hold: 0.3, fall: 0.9, rest: 0.6 }, lean: { degrees: 1.5, azimuth: 90 }, knees: 0.01 },
    { name: "driftBack", seconds: { rise: 0.9, hold: 0.3, fall: 0.9, rest: 0.6 }, lean: { degrees: 1.5, azimuth: -90 }, knees: 0.01 },
  ],

  /** The vehicle brakes hard: a deep lean against its way, the knees soft, and a smaller one as it halts. */
  brakingJolt: [
    { name: "jolt", seconds: { rise: 0.25, hold: 0.7, fall: 0.5, rest: 0.15 }, lean: { degrees: 11, azimuth: 180 }, knees: 0.08 },
    { name: "halt", seconds: { rise: 0.2, hold: 0.1, fall: 0.5, rest: 0.6 }, lean: { degrees: 4, azimuth: 0 }, knees: 0.04 },
  ],

  /** A curve to the left and one to the right: the body leans into each. */
  swayingCurves: [
    { name: "leftCurve", seconds: { rise: 0.8, hold: 1.1, fall: 0.8, rest: 0.3 }, lean: { degrees: 6, azimuth: 90 }, knees: 0.04 },
    { name: "rightCurve", seconds: { rise: 0.8, hold: 1.1, fall: 0.8, rest: 0.5 }, lean: { degrees: 6, azimuth: -90 }, knees: 0.04 },
  ],
} as const satisfies Readonly<Record<string, readonly IRideMove[]>>;
