import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import type { ILandmarkWeightNormalizationInput } from "./ILandmarkWeightNormalizationInput";
import type { ILandmarkWeightNormalizationResult } from "./ILandmarkWeightNormalizationResult";

/**
 * Turn the scores of a landmark detector into the weights of a least squares
 * fit: the inverse variance of each landmark's position in this picture.
 *
 * The error of a detector grows with the subject's size in the picture, so the
 * middle error is `relativeError` times the diagonal `D` of the landmarks:
 *   `w_i = (s_i / median(s))^power / (relativeError * D)^2`.
 * The result does not change when all scores are multiplied by one number.
 *
 * A scale of 25,000 for a face fitter corresponds to a relative error of
 * `1 / sqrt(25000)`, 0.63 percent.
 *
 * Keep unweighted reprojection reporting in `AutoMovieRecoveryHumanPhoto.project`
 * separate from these fitting weights.
 *
 * @reference [GNM](https://github.com/google/GNM): the weights of landmarks
 */
export function normalizeRecoveryLandmarkWeights(
  input: ILandmarkWeightNormalizationInput,
): IAutoMovieResult<
  ILandmarkWeightNormalizationResult,
  IAutoMovieRecoveryError.IUndecided,
  ILandmarkWeightNormalizationResult
> {
  const { points2d, weights, relativeError, power } = input;
  const count: number = weights.length;
  const normalized: Float64Array = new Float64Array(count);
  let validCount: number = 0,
    diagSq: number = 0;
  function undecided(
    path: string,
    value: IAutoMovieRecoveryError.IUndecided["value"],
    expected: string,
    reason: string,
    fix: string,
  ): IAutoMovieResult.IFailure<ILandmarkWeightNormalizationResult, IAutoMovieRecoveryError.IUndecided> {
    return {
      success: false,
      value: {
        normalized: normalized.fill(0),
        validCount,
        diagSq,
        errorPx: 0,
        degenerate: true,
      },
      errors: [
        {
          domain: "recovery",
          kind: "undecided",
          severity: "error",
          path,
          value,
          expected,
          reason,
          fix,
        },
      ],
    };
  }
  const validOptions: boolean = relativeError > 0 && power >= 0 && points2d.length === 2 * count;
  if (!validOptions)
    return undecided(
      "$input",
      { termination: "invalidInput" },
      "A positive relative error, a power of at least 0 and two coordinates for each score.",
      "The error, the power or the lengths of the arrays are invalid.",
      "Supply matching coordinates and scores with the detector's relative error.",
    );
  const valid: number[] = [];
  let minX: number = Infinity,
    maxX: number = -Infinity,
    minY: number = Infinity,
    maxY: number = -Infinity;
  for (let i: number = 0; i < count; ++i) {
    const score: number = weights[i]!;
    if (score > 0) {
      valid.push(i);
      minX = Math.min(minX, points2d[2 * i]!);
      maxX = Math.max(maxX, points2d[2 * i]!);
      minY = Math.min(minY, points2d[2 * i + 1]!);
      maxY = Math.max(maxY, points2d[2 * i + 1]!);
    } else if (score <= 0) {
      // A nonpositive score is an intentional omission.
    } else {
      return undecided(
        `$input.weights[${i}]`,
        { termination: "invalidInput" },
        "Scores that are positive, zero or negative.",
        "The score has no defined sign and is neither active nor an intentional omission.",
        "Supply a numeric detector score for every landmark.",
      );
    }
  }
  validCount = valid.length;
  if (validCount === 0)
    return undecided(
      "$input.weights",
      { termination: "missingEvidence", required: 1, limit: 0, unit: "landmarks" },
      "At least one landmark with a positive score.",
      "No landmark is left to weigh.",
      "Supply landmarks with positive scores.",
    );
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  diagSq = spanX * spanX + spanY * spanY;
  // A box no larger than the rounding of its coordinates has no measured size.
  const step: number = Number.EPSILON *
    Math.max(Math.abs(minX), Math.abs(maxX), Math.abs(minY), Math.abs(maxY));
  const rounding: number = step * step;
  // Detects overflow of the squared diagonal.
  const representableDiagonal: boolean = diagSq > rounding && diagSq < Infinity;
  if (!representableDiagonal)
    return undecided(
      "$input.points2d",
      { termination: "singular", residual: diagSq, bound: rounding, unit: "px^2" },
      "Landmarks that span a box of representable size.",
      "The landmarks lie in one point or beyond the range of numbers.",
      "Supply landmarks that are apart in the picture.",
    );
  // log((low + high) / 2) without a sum that could overflow.
  const sorted: number[] = valid.map((i: number): number => weights[i]!).sort(
    (a: number, b: number): number => a - b,
  );
  const low: number = sorted[Math.floor((validCount - 1) / 2)]!;
  const high: number = sorted[Math.floor(validCount / 2)]!;
  const logMedian: number =
    AutoMovieGeometryMath.log(high) +
    AutoMovieGeometryMath.log(0.5 * (1 + low / high));
  const logScale: number =
    -2 * AutoMovieGeometryMath.log(relativeError) -
    AutoMovieGeometryMath.log(diagSq);
  for (const i of valid) {
    const weight: number = AutoMovieGeometryMath.exp(
      logScale + power * (AutoMovieGeometryMath.log(weights[i]!) - logMedian),
    );
    const representableWeight: boolean = weight > 0 && weight < Infinity;
    if (!representableWeight)
      return undecided(
        `$input.weights[${i}]`,
        { termination: "nonfinite", unit: "px^-2" },
        "Weights within the range of numbers.",
        "The weight of a landmark is outside the representable range.",
        "Check the relative error, the power and the size of the landmarks.",
      );
    normalized[i] = weight;
  }
  return {
    success: true,
    value: {
      normalized,
      validCount,
      diagSq,
      errorPx: relativeError * Math.sqrt(diagSq),
      degenerate: false,
    },
  };
}
