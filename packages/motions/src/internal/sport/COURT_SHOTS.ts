import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICourtShot } from "./ICourtShot";

/** The palm under and behind the ball, tilted so many degrees from up to ahead, with the wrist laid back. */
const under = (
  degrees: number,
): { palm: IAutoMovieVector3; fingers: IAutoMovieVector3 } => {
  const angle = (degrees * Math.PI) / 180;
  return {
    palm: { x: 0, y: Math.cos(angle), z: Math.sin(angle) },
    fingers: { x: 0, y: Math.sin(angle), z: -Math.cos(angle) },
  };
};

/** The palm toward the ball from its side, the fingers up. */
const BESIDE = { palm: { x: -1, y: 0, z: 0 }, fingers: { x: 0, y: 1, z: 0 } };

/**
 * The shots of basketball by the way of both hands. The wrist ends turned over, so the
 * ball spins backward. Authored.
 */
export const COURT_SHOTS: Readonly<Record<"jumpShot" | "layup", ICourtShot>> = {
  jumpShot: {
    shoots: [
      { from: "middle", out: 4, up: -26, stretch: 0.55, ...under(45) },
      { from: "middle", out: 6, up: 40, stretch: 0.55, ...under(45) },
      { out: 0, up: 60, stretch: 0.94, ...under(70) },
      { out: 0, up: 60, stretch: 0.98, ...under(125) },
    ],
    guides: { until: "release", place: { out: 8, up: 52, stretch: 0.7, ...BESIDE } },
    air: [0.45, 0.25, 0.3],
    seconds: { load: 0.15, gather: 0.19, recover: 0.34 },
    depth: 58,
  },
  layup: {
    shoots: [
      { from: "middle", out: 6, up: -32, stretch: 0.55, ...under(45) },
      { from: "middle", out: 10, up: 34, stretch: 0.55, ...under(60) },
      { out: 0, up: 68, stretch: 0.97, ...under(60) },
      { out: 0, up: 68, stretch: 0.99, ...under(80) },
    ],
    // The free arm shields the ball from a defender once the body is in the air.
    guides: { until: "flight", place: { out: 35, up: 10, stretch: 0.5, ...BESIDE } },
    air: [0.45, 0.25, 0.3],
    seconds: { load: 0.14, gather: 0.18, recover: 0.34 },
    depth: 48,
  },
};
