import type { ICourtStance } from "./ICourtStance";

/** The low stances of basketball. Authored. */
export const COURT_STANCES: Readonly<Record<"boxOut" | "ready", ICourtStance>> = {
  // The arms are wide, so an opponent behind feels them on both sides.
  boxOut: {
    seconds: { set: 0.35, hold: 1, relax: 0.35 }, depth: 0.12, pitch: 18,
    hand: { out: 35, up: 5, stretch: 0.5, palm: { x: -1.4, y: 0.64, z: -0.77 }, fingers: { x: 0, y: 0.77, z: 0.64 } },
  },
  ready: {
    seconds: { set: 0.3, hold: 1, relax: 0.35 }, depth: 0.08, pitch: 12,
    hand: { out: 0, up: -24, stretch: 0.5, palm: { x: -1.7, y: 0.91, z: -0.42 }, fingers: { x: 0, y: 0.42, z: 0.91 } },
  },
};
