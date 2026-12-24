import type { ICourtStroke } from "./ICourtStroke";

/**
 * The planted skills of both hands in basketball. The pass counts its places from the
 * middle of the shoulders and the contest from each shoulder. Authored.
 */
export const COURT_STROKES: Readonly<Record<"chestPass" | "highHandContest", ICourtStroke>> = {
  chestPass: {
    seconds: {
      prepare: 0.37,
      attack: 0.24,
      follow: 0.22,
      hold: 0.3,
      relax: 0.34,
    },
    depth: 0.025,
    pitch: 6,
    ready: { x: 0, y: -0.2, z: 0.31 },
    stroke: { x: 0, y: -0.25, z: 0.76 },
    strokeEnd: { x: 0.06, y: -0.25, z: 0.84 },
  },
  highHandContest: {
    seconds: {
      prepare: 0.34,
      attack: 0.55,
      follow: 0.22,
      hold: 0.24,
      relax: 0.34,
    },
    depth: 0.05,
    pitch: 7,
    ready: { x: 0.1, y: 0.34, z: 0.175 },
    stroke: { x: 0.1, y: 0.73, z: 0.21 },
  },
};
