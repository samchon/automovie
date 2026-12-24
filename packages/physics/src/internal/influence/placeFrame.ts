import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";

import { readFrameTurn } from "../loose-simulation/readFrameTurn";

/** Write a frame in motion as one whose velocity is known and that no link moves. */
export function placeFrame(
  frame: Float64Array,
): AutoMovieGeometryFrameRuleOperations.IFramePlace {
  const [x, y, z, w] = readFrameTurn(frame);
  return {
    at: {
      position: { x: frame[0], y: frame[1], z: frame[2] },
      rotation: { x, y, z, w },
    },
    sources: [],
    given: frame.slice(12, 18),
  };
}
