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
  let lower: IBound | null = null,
    upper: IBound | null = null;
  const spans: number[] = [];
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
    spans.push(span);
    // Detects overflow of this code's own arithmetic.
    const representableSpan: boolean = span > 0 && span < Infinity;
    if (!representableSpan) {
      tell(
        `$input.distances[${i}].between`,
        "Use two distinct sites with finite separation.",
      );
      continue;
    }
    const usableMeasurement: boolean = source.trim().length > 0 &&
      (revision === undefined || revision.trim().length > 0) &&
      distanceM > 0 && distanceM < Infinity &&
      (uncertaintyM === null || (uncertaintyM >= 0 && uncertaintyM < distanceM));
    if (!usableMeasurement) {
      tell(
        `$input.distances[${i}]`,
        "Check the source, revision, distance and error bound of the measurement.",
      );
      continue;
    }
    logarithms.push(AutoMovieGeometryMath.log(distanceM / span));
    if (uncertaintyM === null) continue;
    const least: number = (distanceM - uncertaintyM) / span,
      most: number = (distanceM + uncertaintyM) / span;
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
  const metresPerUnit: number | null =
    stated ??
    (lower !== null && upper !== null
      ? (lower.value + upper.value) / 2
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
    (metresPerUnit > 0 && metresPerUnit < Infinity);
  if (!representableScale)
    tell("$input.distances", "The measured lengths give an unrepresentable scale.");
  const value: AutoMovieRecoveryPhotoCalibration.IScale | null = metresPerUnit === null || !representableScale
    ? null
    : {
        metresPerUnit,
        minimum: lower?.value ?? null,
        maximum: upper?.value ?? null,
        differencesM: distances.map(
          ({ distanceM }: AutoMovieRecoveryPhotoCalibration.IDistance, i: number): number => spans[i]! * metresPerUnit - distanceM,
        ),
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
