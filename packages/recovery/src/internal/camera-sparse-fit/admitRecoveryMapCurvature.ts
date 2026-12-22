import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCurvatureAdmission,
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";

/**
 * Check whether requested curvature scratch and retained factors fit
 * simultaneously in the declared resident-entry and linear-work bounds.
 */
export function admitRecoveryMapCurvature(
  cameraWidth: number,
  points: number,
  observations: number,
  baseRetained: number,
  maxResidentEntries: number,
  maxLinearEntries: number,
  charge: AutoMovieRecoveryBudgetCallback.Charge,
): IAutoMovieResult<IAutoMovieRecoveryCurvatureAdmission, IAutoMovieRecoveryError.ISceneBudget | IAutoMovieRecoveryError.IAdmission, null> {
  const charged: ReturnType<typeof charge> = charge(512);
  if (charged?.success === false) return charged;
  const fixed: number = baseRetained + 256;
  if (baseRetained < 1 || maxResidentEntries < 1 || fixed > maxResidentEntries)
    return refuseRecoveryAdmission("$input.maxResidentEntries", { baseRetained, required: fixed, limit: maxResidentEntries },
      "Capacity for the already retained fit state and its fixed curvature metadata.", "camera-curvature: bounded requested metadata required",
      "Provide at least one retained entry and enough capacity for the required metadata.");
  if (
    cameraWidth <= 0 ||
    points <= 0 ||
    observations <= 0 ||
    baseRetained <= 0 ||
    maxResidentEntries <= 0 ||
    maxLinearEntries <= 0
  )
    return refuseRecoveryAdmission("$input", { cameraWidth, points, observations, baseRetained, maxResidentEntries, maxLinearEntries },
      "Positive fit populations and work limits.", "camera-curvature: positive safe fit bounds required",
      "Supply positive populations and explicit positive work and resident budgets.");
  const width: number = cameraWidth + 3 * points;
  const coefficients: number = width + observations * (cameraWidth + 3);
  const seed: number = 4 * observations + 256;
  const cw2: number = cameraWidth * cameraWidth;
  const optional: number =
    8 *
      (cw2 +
        3 * points * cameraWidth +
        9 * points +
        coefficients +
        width +
        observations +
        1) +
    8192;
  const complete: number = fixed + seed + optional;
  const work: number =
    131072 * (observations + 1) +
    128 *
      (points * cw2 +
        cw2 * cameraWidth +
        observations * cw2 +
        points * cameraWidth +
        cw2 +
        width +
        observations +
        1);
  if (
    width <= 0 ||
    coefficients <= 0 ||
    seed <= 0 ||
    optional <= 0 ||
    fixed <= 0 ||
    complete <= 0 ||
    work <= 0
  )
    return refuseRecoveryAdmission("$input.maxResidentEntries", { width, coefficients, seed, optional, fixed, complete, work },
      "Positive representable work and storage estimates.", "camera-curvature: bounded requested metadata required",
      "Use fit populations and budgets within the available numerical range.");
  const eligible: boolean =
    complete <= maxResidentEntries && optional <= maxLinearEntries;
  return {
    success: true,
    value: { eligible, retainedEntries: eligible ? complete : fixed, work },
  };
}
