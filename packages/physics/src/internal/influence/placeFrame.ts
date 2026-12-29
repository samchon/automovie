import type { AutoMovieGeometryFrameRuleOperations } from "@automovie/geometry";

import { readFrameTurn } from "../loose-simulation/readFrameTurn";

/** One writable placement per member of a prepared rule. */
export function createFramePlace() {
  return {
    at: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    sources: [],
    given: new Float64Array(6),
  };
}

/** Write a frame in motion as one whose velocity is known and that no link moves. */
export function placeFrame(
  frame: Float64Array,
  out: ReturnType<typeof createFramePlace> = createFramePlace(),
): AutoMovieGeometryFrameRuleOperations.IFramePlace {
  const { at: { position, rotation }, given } = out;
  position.x = frame[0]!;
  position.y = frame[1]!;
  position.z = frame[2]!;
  [rotation.x, rotation.y, rotation.z, rotation.w] = readFrameTurn(frame);
  for (let i = 0; i < 6; ++i) given[i] = frame[12 + i]!;
  return out;
}
