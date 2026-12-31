import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ILooseEndAlong } from "./ILooseEndAlong";

/**
 * Find on which piece of a cord a place along it lies at a second, and at which share of it.
 *
 * A length beyond an end of the cord is that end.
 */
export function readAlong(
  { at, reaches }: ILooseEndAlong,
  second: number,
  side: "left" | "right",
): { readonly reach: ILooseEndAlong.IReach; readonly share: number } {
  const length: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(at, second, side, length);
  const reach: ILooseEndAlong.IReach = reaches.find(
    ({ to }) => length[0] <= to,
  ) ?? reaches[reaches.length - 1];
  const { from, to } = reach;
  return {
    reach,
    share: to > from
      ? Math.min(1, Math.max(0, (length[0] - from) / (to - from)))
      : 0,
  };
}
