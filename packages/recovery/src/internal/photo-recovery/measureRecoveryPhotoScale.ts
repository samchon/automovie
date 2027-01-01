import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import type { AutoMovieRecoveryPhotoCalibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { recoveryFinding } from "../operation-results/recoveryFinding";

/**
 * Find the metres of one site unit from measured lengths.
 *
 * Every length with an error bound allows an interval of scales, and the true
 * one lies in all of them. The middle of what they share is taken. Lengths
 * without a bound decide only where no other does, by their geometric mean. So
 * do lengths that contradict each other. A stated unit always stands.
 *
 * @param distances The measured lengths. An unusable one is named and left out.
 * @param siteUnitM The metres of a site unit where they are known.
 * @returns The scale, or null when nothing states one.
 */
export function measureRecoveryPhotoScale(
  distances: readonly AutoMovieRecoveryPhotoCalibration.IDistance[],
  siteUnitM: number | null,
): IAutoMovieResult<AutoMovieRecoveryPhotoCalibration.IScale | null, IAutoMovieRecoveryError> {
  const errors: IAutoMovieRecoveryError[] = [];
  function tell(path: string, reason: string): void {
    errors.push(recoveryFinding(path, "refused", reason));
  }
  const stated: number | null = siteUnitM !== null && siteUnitM > 0 && siteUnitM < Infinity
    ? siteUnitM
    : null;
  if (siteUnitM !== null && stated === null)
    tell("$input.siteUnitM", "Use a positive length in metres.");
  function representable(value: number): boolean {
    return value - value === 0;
  }
  let lower: IBound | null = null,
    upper: IBound | null = null;
  const spans: (number | null)[] = new Array<number | null>(distances.length).fill(null);
  const measured: boolean[] = new Array<boolean>(distances.length).fill(false);
  const logarithms: number[] = [];
  for (
    const [i, { between, distanceM, uncertaintyM, source, revision }] of
    distances.entries()
  ) {
    const span: number = AutoMovieGeometryMath.norm(
      between[1].map(
        (value: number, k: number): number => value - between[0][k]!,
      ),
    );
    // Detects overflow of this code's own arithmetic.
    const representableSpan: boolean = span > 0 && span < Infinity && representable(span);
    if (!representableSpan) {
      tell(
        `$input.distances[${i}].between`,
        "Use two distinct sites with finite separation.",
      );
      continue;
    }
    spans[i] = span;
    const usableMeasurement: boolean = source.trim().length > 0 &&
      (revision === undefined || revision.trim().length > 0) &&
      distanceM > 0 && distanceM < Infinity && representable(distanceM) &&
      (uncertaintyM === null || (uncertaintyM >= 0 && uncertaintyM < distanceM && representable(uncertaintyM)));
    if (!usableMeasurement) {
      tell(
        `$input.distances[${i}]`,
        "Check the source, revision, distance and error bound of the measurement.",
      );
      continue;
    }
    const ratio: number = distanceM / span;
    if (!(ratio > 0 && ratio < Infinity && representable(ratio))) {
      tell(`$input.distances[${i}]`, "The measured ratio is outside the representable range.");
      continue;
    }
    // Apply the length interval before division so nearly equal endpoints
    // do not cancel after two independent quotients have rounded.
    const bound: number = uncertaintyM ?? 0;
    const least: number = (distanceM - bound) / span;
    const sum: number = distanceM + bound;
    // The sum may overflow even though the quotient is representable.
    const most: number = sum === Infinity ? ratio + bound / span : sum / span;
    if (!(least > 0 && least < Infinity && most > 0 && most < Infinity &&
      representable(least) && representable(most))) {
      tell(`$input.distances[${i}]`, "The error bound is outside the representable range.");
      continue;
    }
    measured[i] = true;
    logarithms.push(AutoMovieGeometryMath.log(ratio));
    if (uncertaintyM === null) continue;
    if (lower === null || least > lower.value) lower = { value: least, source };
    if (upper === null || most < upper.value) upper = { value: most, source };
  }
  // Each bound is a quotient of rounded numbers.
  if (
    lower !== null &&
    upper !== null &&
    lower.value > upper.value * (1 +
    ROUNDING)
  ) {
    tell(
      "$input.distances",
      `The lengths "${lower.source}" and "${upper.source}" contradict each other.`,
    );
    lower = null;
    upper = null;
  }
  if (stated !== null) {
    const against: IBound | null =
      lower !== null && stated < lower.value * (1 - ROUNDING)
        ? lower
        : upper !== null && stated > upper.value * (1 + ROUNDING)
          ? upper
          : null;
    if (against !== null)
      tell("$input.distances", `The length "${against.source}" contradicts the stated unit of the sites.`);
  }
  // Within the rounding allowance we cannot establish a contradiction,
  // but a reversed interval still supplies no common bounds.
  if (lower !== null && upper !== null && lower.value > upper.value) {
    tell("$input.distances", "Rounding leaves no representable common scale interval.");
    lower = null;
    upper = null;
  }
  const metresPerUnit: number | null =
    stated ??
    (lower !== null && upper !== null
      ? lower.value + (upper.value - lower.value) / 2
      : logarithms.length === 0
        ? null
        : AutoMovieGeometryMath.exp(
            logarithms.reduce(
              (sum: number, value: number): number =>
                sum + value / logarithms.length,
              0,
            ),
          ));
  const representableScale: boolean = metresPerUnit === null ||
    (metresPerUnit > 0 && metresPerUnit < Infinity && representable(metresPerUnit));
  if (!representableScale)
    tell("$input.distances", "The measured lengths give an unrepresentable scale.");
  const differencesM: (number | null)[] = [];
  if (metresPerUnit !== null && representableScale) {
    for (const [i, { distanceM }] of distances.entries()) {
      if (!measured[i] || spans[i] === null) {
        differencesM.push(null);
        continue;
      }
      const scaled: number = spans[i]! * metresPerUnit;
      const difference: number = scaled - distanceM;
      if (!(scaled > 0 && scaled < Infinity && difference > -Infinity && difference < Infinity &&
        representable(scaled) && representable(difference))) {
        tell(`$input.distances[${i}]`, "The scaled length residual is outside the representable range.");
        differencesM.push(null);
        continue;
      }
      differencesM.push(difference);
    }
  }
  const value: AutoMovieRecoveryPhotoCalibration.IScale | null = metresPerUnit === null || !representableScale
    ? null
    : {
        metresPerUnit,
        minimum: lower?.value ?? null,
        maximum: upper?.value ?? null,
        differencesM,
      };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** A difference, a norm, a sum and a quotient round a bound at most this much. */
const ROUNDING: number = 8 * Number.EPSILON;

interface IBound {
  readonly value: number;
  readonly source: string;
}
