import type { IAutoMovieRecoveryError, IAutoMovieResult } from "@automovie/interface";

import type { AutoMovieRecoveryPhotoCalibration as Calibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { recoveryFinding } from "../operation-results/recoveryFinding";

/**
 * Find the metres of one site unit from measured lengths.
 *
 * Every length with an error bound allows an interval of scales, and the true
 * one lies in all of them. The middle of what they share is taken. Lengths
 * without a bound decide only where no other does, by their geometric mean.
 *
 * @param distances The measured lengths.
 * @param siteUnitM The metres of a site unit where they are known.
 * @returns The scale, or null when nothing states one.
 */
export function measureRecoveryPhotoScale(
  distances: readonly Calibration.IDistance[],
  siteUnitM: number | null,
): IAutoMovieResult<Calibration.IScale | null, IAutoMovieRecoveryError, null> {
  function refuse(path: string, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.IDiagnostic> {
    return { success: false, value: null, errors: [recoveryFinding(path, "refused", reason)] };
  }
  if (siteUnitM !== null && siteUnitM <= 0) return refuse("$input.siteUnitM", "Use a positive length in metres.");
  let lower: IBound | null = null,
    upper: IBound | null = null;
  const spans: number[] = [];
  for (const [i, { between, distanceM, uncertaintyM, source, revision }] of distances.entries()) {
    const span: number = Math.hypot(...between[1].map((value: number, k: number): number => value - between[0][k]!));
    // Detects overflow of this code's own arithmetic.
    if (span <= 0 || span === Infinity)
      return refuse(`$input.distances[${i}].between`, "Use two distinct sites with finite separation.");
    if (
      !source.trim() || revision?.trim() === "" || distanceM <= 0 ||
      (uncertaintyM !== null && (uncertaintyM < 0 || uncertaintyM >= distanceM))
    )
      return refuse(`$input.distances[${i}]`, "Check the source, revision, distance and error bound of the measurement.");
    spans.push(span);
    if (uncertaintyM === null) continue;
    const least: number = (distanceM - uncertaintyM) / span,
      most: number = (distanceM + uncertaintyM) / span;
    if (lower === null || least > lower.value) lower = { value: least, source };
    if (upper === null || most < upper.value) upper = { value: most, source };
  }
  // Each bound is a quotient of rounded numbers.
  if (lower !== null && upper !== null && lower.value > upper.value * (1 + ROUNDING))
    return refuse("$input.distances", `The lengths "${lower.source}" and "${upper.source}" contradict each other.`);
  if (siteUnitM !== null) {
    const against: IBound | null =
      lower !== null && siteUnitM < lower.value * (1 - ROUNDING)
        ? lower
        : upper !== null && siteUnitM > upper.value * (1 + ROUNDING)
          ? upper
          : null;
    if (against !== null)
      return refuse("$input.distances", `The length "${against.source}" contradicts the stated unit of the sites.`);
  } else if (distances.length === 0) return { success: true, value: null };
  const metresPerUnit: number =
    siteUnitM ??
    (lower !== null && upper !== null
      ? (lower.value + upper.value) / 2
      : Math.exp(
          distances.reduce(
            (sum: number, { distanceM }: Calibration.IDistance, i: number): number =>
              sum + Math.log(distanceM / spans[i]!) / distances.length,
            0,
          ),
        ));
  return {
    success: true,
    value: {
      metresPerUnit,
      minimum: lower?.value ?? null,
      maximum: upper?.value ?? null,
      differencesM: distances.map(
        ({ distanceM }: Calibration.IDistance, i: number): number => spans[i]! * metresPerUnit - distanceM,
      ),
    },
  };
}

/** A difference, a norm, a sum and a quotient round a bound at most this much. */
const ROUNDING: number = 8 * Number.EPSILON;

interface IBound {
  readonly value: number;
  readonly source: string;
}
