import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryImageSupportsPreparation,
} from "../contracts";

import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import type { IRecoveryImageViewSelection } from "./IRecoveryImageViewSelection";
import { measureRecoveryImageSupports } from "./measureRecoveryImageSupports";
import { selectRecoveryImageViews } from "./selectRecoveryImageViews";

/**
 * Prepare a common row domain for calibrated silhouette supports. The result
 * serves a loft, which has one solid section at every height: a row with several
 * runs is read by its outer edges. Views and rows that cannot be used are left
 * out and named, and the directions and supports cover the remaining views. A
 * limit without a meaning is lifted and named.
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
  const findings: IAutoMovieRecoveryError.IAdmission[] = [];
  const settled: IAutoMovieRecoveryImageSupportsPreparation.ILimits = settleRecoverySettings(
    limits,
    "$input.limits",
    ["maxViews", "maxRows"],
    findings,
  );
  findings.push(...selected.findings);
  const measured: ReturnType<typeof measureRecoveryImageSupports> =
    measureRecoveryImageSupports(selected.observation, settled);
  if (measured.success && findings.length === 0) return measured;
  return {
    success: false,
    value: measured.value,
    errors: [...findings, ...(measured.success ? [] : measured.errors)],
  };
}
