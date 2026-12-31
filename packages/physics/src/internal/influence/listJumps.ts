import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { listFrameSeconds } from "./listFrameSeconds";

/** Greatest share by which the two sides of a smooth knot differ through rounding. */
const ROUNDING: number = 1 / 1_099_511_627_776;

/**
 * List the seconds at which a curve or its rate jumps, so that a force which reads it
 * jumps too. A curve that ends stands still from then on.
 */
export function listJumps(
  source: AutoMoviePhysicsInfluencePreparing.IFrame | AutoMoviePhysicsInfluencePreparing.IMove | IAutoMovieStagedCurve | null,
  start: number = -Infinity,
  end: number = Infinity,
): number[] {
  if (!source) return [];
  if ("type" in source)
    return source.type === "moves" ? listJumps(source.move, start, end) : source.type === "made" ? source.members.flatMap((
    { frame },
  ) => listJumps(frame, start, end)) : [];
  if ("place" in source)
    return [...listJumps(source.place, start, end), ...listJumps(source.attitude, start, end)];
  const { width } = source;
  return listFrameSeconds(source, start, end).filter((second) => {
    const [left, right]: [Float64Array, Float64Array] = [
      new Float64Array(2 * width),
      new Float64Array(2 * width),
    ];
    const [before, after]: [Float64Array, Float64Array] = [
      new Float64Array(2 * width),
      new Float64Array(2 * width),
    ];
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(source, second, "left", left, before);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(source, second, "right", right, after);
    left.set(before.subarray(0, width), width);
    right.set(after.subarray(0, width), width);
    return left.some(
      (value, at) => Math.abs(value - right[at]) > ROUNDING * Math.max(Math.abs(value), Math.abs(right[at])),
    );
  });
}
