import type { stretchedArm } from "./stretchedArm";

const BESIDE = { palm: { x: -1, y: 0, z: 0 }, fingers: { x: 0, y: 1, z: 0 } };

/** A jump for a ball that comes off the board, taken overhead and pulled under the chin. Authored. */
export const COURT_REBOUND = {
  seconds: { load: 0.15, gather: 0.19, recover: 0.34 },

  /** Degrees the knees bend for the spring. */
  depth: 58,

  /** The share of the flight at which the hands close. */
  grab: 0.48,

  /** The hands leave room for a ball a little wider than the head. */
  hands: {
    grab: { from: "middle", out: 0, up: 68, stretch: 0.97, beside: 1.1, ...BESIDE },
    secure: { from: "middle", out: 0, up: -14, stretch: 0.5, beside: 1.1, ...BESIDE },
  } satisfies Record<string, stretchedArm.IPlace>,
};
