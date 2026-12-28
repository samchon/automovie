import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import { recoveryFinding } from "../operation-results/recoveryFinding";
import { refuseRecoveryCameraBudget } from "../operation-results/refuseRecoveryCameraBudget";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { tellRecoverySettings } from "../operation-settings/tellRecoverySettings";
import type { IRecoveryPhotoBudget } from "./IRecoveryPhotoBudget";
import type { IRecoveryPhotoRatio } from "./IRecoveryPhotoRatio";
import type { IRecoveryPhotoRatioRow } from "./IRecoveryPhotoRatioRow";
import type { IRecoveryPhotoRow } from "./IRecoveryPhotoRow";
import type { IRecoveryPhotoSensitivity } from "./IRecoveryPhotoSensitivity";
import { measureRecoveryPhotoSensitivity } from "./measureRecoveryPhotoSensitivity";

/**
 * Test a ratio change while allowing its reference length to vary.
 *
 * For a/b write da = b δ + a s and db = b s. The chart determinant
 * is b². The quotient rule gives d(a/b) = δ for every s, including
 * a common dilation. Keep all other nuisance columns. In the returned
 * compensation, the fractional reference change s comes first.
 *
 * This chart tests a differential at one admitted profile. A finite
 * ratio edit also has the cross term b δ s and needs a nonlinear refit.
 * The screen certifies only the transformed binary64 measurement rows.
 */
export function measureRecoveryPhotoRatio(
  ratio: IRecoveryPhotoRatio,
  design: readonly IRecoveryPhotoRatioRow[],
  radii: readonly (number | null)[],
  threshold: number | null,
  given: IRecoveryPhotoBudget,
): IAutoMovieResult<IRecoveryPhotoSensitivity, IAutoMovieRecoveryError, IRecoveryPhotoSensitivity | null> {
  function refuse(
    reason: string,
  ): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IDiagnostic> {
    return {
      success: false,
      value: null,
      errors: [recoveryFinding("$input.ratio", "refused", reason)],
    };
  }
  const { numerator, reference, increment, referenceRadius } = ratio;
  if (
    numerator <= 0 ||
    reference <= 0 ||
    referenceRadius <= 0 ||
    referenceRadius >= 1 ||
    increment === 0
  )
    return refuse("A ratio trial needs positive finite lengths, a nonzero change and a positive reference interval.");
  const value: number = numerator / reference;
  const change: number = reference * increment;
  const offset: number = numerator + change;
  // Detects arithmetic overflow or underflow in the coupled ratio step.
  if (
    Math.abs(value) === Infinity || value === 0 ||
    Math.abs(offset) === Infinity || offset === numerator ||
    Math.abs(value + increment) === Infinity || value + increment === value ||
    offset - numerator * referenceRadius <= 0 ||
    reference - reference * referenceRadius <= 0 ||
    Math.abs(offset + numerator * referenceRadius) === Infinity ||
    Math.abs(reference + reference * referenceRadius) === Infinity
  )
    return refuse("The ratio chart loses its length increment or leaves the positive representable domain.");
  let height: number = 0;
  for (const row of design) if (row.source === "measurement") height++;
  const width: number = 1 + radii.length;
  const required: number = height === 0
    ? width
    : Math.max(height * width, width * width);
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const budget: IRecoveryPhotoBudget = settleRecoverySettings(
    given,
    "$input.budget",
    ["maxEntries"],
    found,
  );
  if (required > budget.maxEntries)
    return refuseRecoveryCameraBudget(
      "$input.budget.maxEntries", required, budget.maxEntries,
      "The coupled ratio chart exceeds the design budget.",
    );
  const rows: IRecoveryPhotoRow[] = [];
  for (const row of design) {
    if (row.source !== "measurement") continue;
    const target: number = row.numerator * change;
    const dilation: number = row.numerator * numerator +
      row.reference * reference;
    // Detects arithmetic overflow in the coupled ratio derivatives.
    if (
      Math.abs(target) === Infinity ||
      Math.abs(dilation) === Infinity ||
      (target === 0 &&
      row.numerator !== 0)
    )
      return refuse("A ratio derivative exceeds the representable range.");
    rows.push({
      source: row.source,
      target,
      nuisance: [dilation, ...row.nuisance],
    });
  }
  return tellRecoverySettings(
    measureRecoveryPhotoSensitivity(
      rows,
      [referenceRadius, ...radii],
      threshold,
      budget,
    ),
    found,
  );
}
