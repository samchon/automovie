import type { IAutoMovieRecoveryCameraResidualsScore } from "@automovie/interface";

/** Whether a score supports more pairs, or as many at a smaller median. */
export function excelsRecoveryResiduals(
  a: IAutoMovieRecoveryCameraResidualsScore.IResult,
  b: IAutoMovieRecoveryCameraResidualsScore.IResult,
): boolean {
  return (
    a.indices.length > b.indices.length ||
    (a.indices.length === b.indices.length &&
      (a.medianPx ??
      Infinity) < (b.medianPx ??
      Infinity))
  );
}
