import { AutoMovieCoreFilmTolerance, AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Fit all reach constraints against one planted crouch at preparation. */
export function fitHumanTrunkCrouch<T, Fallback>(
  maximum: number,
  prepare: (
    depth?: number,
  ) => IAutoMovieResult<T, IAutoMovieMotionError, Fallback>,
): IAutoMovieResult<T, IAutoMovieMotionError, Fallback> {
  type Result = IAutoMovieResult<T, IAutoMovieMotionError, Fallback>;
  const entered: Result = prepare();
  if (entered.success || maximum <= 0 || entered.errors.length === 0 ||
      entered.errors.some((error: IAutoMovieMotionError): boolean => error.kind !== "reach"))
    return entered;
  let accepted: Result | undefined;
  // Brent (1973), chapter 5. Compare linear and angular errors in units
  // of their own limits. The objective guides the search only. A trial
  // without a numerical bound still needs the same contact checks.
  if (maximum > AutoMovieCoreFilmTolerance.REFINEMENT)
    AutoMovieCoreMath.bracketedMinimum(
      trial, 0, maximum, AutoMovieCoreFilmTolerance.REFINEMENT,
    );
  if (accepted === undefined) trial(maximum);
  return accepted ?? entered;

  function trial(depth: number): number {
    if (accepted !== undefined) return 0;
    const lowered: Result = prepare(depth);
    if (lowered.success) {
      accepted = lowered;
      return 0;
    }
    let worst: number = 0;
    for (const { kind, feasible, value } of lowered.errors) {
      if (kind !== "reach" || feasible?.kind !== "range" ||
          feasible.maximum === null || feasible.maximum <= 0 || typeof value !== "number" ||
          value <= feasible.maximum)
        return Infinity;
      worst = Math.max(worst, value / feasible.maximum);
    }
    return worst || Infinity;
  }
}
