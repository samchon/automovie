import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { listFrameSeconds } from "../influence/listFrameSeconds";

/**
 * Whether a curve or a movement keeps one value between two seconds.
 *
 * A cubic that has one value at four seconds of a piece has it everywhere in it, so nothing
 * is taken for still that only looks so.
 */
export function standsWithin(
  source: IAutoMovieStagedCurve | AutoMoviePhysicsInfluencePreparing.IMove | null,
  start: number,
  end: number,
): boolean {
  if (!source) return true;
  if ("place" in source)
    return standsWithin(source.place, start, end) &&
    standsWithin(source.attitude, start, end);
  const first: Float64Array = new Float64Array(source.width);
  const next: Float64Array = new Float64Array(source.width);
  Cubic.readStagedCurve(source, start, "right", first);
  const knots: readonly number[] = [
    start,
    ...listFrameSeconds(source).filter((second) => second > start && second < end),
    end,
  ];
  return knots.every((knot, at) => at === 0 || [1, 2, 3].every((third) => {
    Cubic.readStagedCurve(source, knots[at - 1] + ((knot - knots[at - 1]) * third) / 3, "left", next);
    return next.every((value, k) => value === first[k]);
  }));
}
