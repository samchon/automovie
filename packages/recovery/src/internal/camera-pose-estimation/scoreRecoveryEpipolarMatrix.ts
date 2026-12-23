import type { IAutoMovieRecoveryCameraResidualsScore } from "@automovie/interface";

import { measureRecoveryEpipolarErrors } from "../image-calibration/measureRecoveryEpipolarErrors";
import { scoreRecoveryCameraResiduals } from "../image-calibration/scoreRecoveryCameraResiduals";

/** Score all pairs against one pixel epipolar matrix by their Sampson distance. */
export function scoreRecoveryEpipolarMatrix(
  matrix: readonly number[],
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
  maximumSampsonErrorPx: number,
): IAutoMovieRecoveryCameraResidualsScore.IResult {
  return scoreRecoveryCameraResiduals(
    measureRecoveryEpipolarErrors(matrix, first, second).map(
      (error: { signedSampsonPx: number } | null): number | null => error?.signedSampsonPx ?? null,
    ),
    maximumSampsonErrorPx,
  );
}
