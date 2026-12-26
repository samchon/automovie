import type { IAutoMovieFrameOffset } from "@automovie/interface";

import { frame } from "../../catalog/stage";

/** A frame at the ball's surface, with +Y toward its centre. The radius follows the specimen. */
export function ballContact(side: "below" | "behind" | "left" | "right"): IAutoMovieFrameOffset {
  const centre = frame("ball", "grip");
  const radius = (share: 1 | -1) => ({ type: "length", from: centre, to: frame("ball", "top"), share } as const);
  const position = { x: 0, y: 0, z: 0 };
  const quarter = Math.sqrt(0.5);
  if (side === "below")
    return {
      type: "offset", from: centre, shift: { y: radius(-1) },
      by: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    };
  if (side === "behind")
    return {
      type: "offset", from: centre, shift: { z: radius(-1) },
      by: { position, rotation: { x: quarter, y: 0, z: 0, w: quarter } },
    };
  const sign = side === "left" ? 1 : -1;
  return {
    type: "offset", from: centre, shift: { x: radius(sign) },
    by: { position, rotation: { x: 0, y: 0, z: sign * quarter, w: quarter } },
  };
}
