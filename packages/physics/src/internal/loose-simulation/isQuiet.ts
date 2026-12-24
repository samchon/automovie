import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { listFrameSeconds } from "../influence/listFrameSeconds";
import type { ILooseCase } from "./ILooseCase";

/**
 * Whether nothing that leads or acts changes between two seconds.
 *
 * A cubic that has one value at four seconds of a piece has it everywhere in it, so nothing
 * is taken for still that only looks so.
 */
export function isQuiet({ movers, laws, rigids }: ILooseCase, start: number, end: number): boolean {
  // Of an outside force nobody tells whether it stays, nor of a body whether it goes on changing.
  if (laws.some(({ vary }) => vary !== null) || rigids.some(({ outside, shape }) => outside !== null || !shape.firm)) return false;
  function stands(curve: IAutoMovieStagedCurve | null): boolean {
    if (!curve) return true;
    const first: Float64Array = new Float64Array(curve.width);
    const next: Float64Array = new Float64Array(curve.width);
    Cubic.readStagedCurve(curve, start, "right", first);
    const knots: readonly number[] = [start, ...listFrameSeconds(curve).filter((second) => second > start && second < end), end];
    return knots.every((knot, at) => at === 0 || [1, 2, 3].every((third) => {
      Cubic.readStagedCurve(curve, knots[at - 1] + ((knot - knots[at - 1]) * third) / 3, "left", next);
      return next.every((value, k) => value === first[k]);
    }));
  }
  return movers.every(({ move: { place, attitude } }) => stands(place) && stands(attitude)) && laws.every(({ law }) => stands(law.size));
}
