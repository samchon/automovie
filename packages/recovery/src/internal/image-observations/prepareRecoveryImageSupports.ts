import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageSupportsPreparation,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRecoveryImageViewSelection } from "./IRecoveryImageViewSelection";
import { measureRecoveryImageSupports } from "./measureRecoveryImageSupports";
import { selectRecoveryImageViews } from "./selectRecoveryImageViews";

/**
 * Prepare a common row domain for calibrated silhouette supports. The result
 * serves a loft, which has one solid section at every height: a row with several
 * runs is read by its outer edges. Views and rows that cannot be used are left
 * out and named, and the directions and supports cover the remaining views.
 */
export function prepareRecoveryImageSupports(
  observation: IAutoMovieRecoveryImageObservation,
  limits: IAutoMovieRecoveryImageSupportsPreparation.ILimits,
): IAutoMovieResult<
  IAutoMovieRecoveryImageSupportsPreparation.IResult,
  IAutoMovieRecoveryError.IAdmission,
  IAutoMovieRecoveryImageSupportsPreparation.IResult | null
> {
  const selected: IRecoveryImageViewSelection = selectRecoveryImageViews(
    observation,
  );
  const measured: ReturnType<typeof measureRecoveryImageSupports> =
    measureRecoveryImageSupports(selected.observation, limits);
  if (measured.success && selected.findings.length === 0) return measured;
  return {
    success: false,
    value: measured.value,
    errors: [...selected.findings, ...(measured.success ? [] : measured.errors)],
  };
}
