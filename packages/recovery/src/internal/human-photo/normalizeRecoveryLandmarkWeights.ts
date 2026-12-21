import type {
  IAutoMovieRecoveryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { ILandmarkWeightNormalizationInput } from "./ILandmarkWeightNormalizationInput";
import type { ILandmarkWeightNormalizationResult } from "./ILandmarkWeightNormalizationResult";

/**
 * Smallest positive normal IEEE-754 float32 (2^-126).
 *
 * Excluding subnormals below this floor keeps normalization consistent across
 * flush-to-zero (FTZ) and IEEE-754 backends.
 */
const MIN_NORMAL_F32: number = 1.1754943508222875e-38;

/**
 * Normalize positive 2D landmark weights in log space for detector-scale and
 * image-resolution invariance:
 *   w_norm_i = targetScale * (w_i / median(w_valid))^power / D_bbox^2.
 *
 * Ported from google/GNM commit 786bc242b0c3 (Apache-2.0),
 * `gnm/prediction/fitter/processors/landmark_weights.py:92-170,345-437`.
 * Copyright 2026 Google LLC.
 *
 * Keep unweighted reprojection reporting in `AutoMovieRecoveryHumanPhoto.project`
 * separate from these fitting weights.
 */
export function normalizeRecoveryLandmarkWeights(
  input: ILandmarkWeightNormalizationInput,
): IAutoMovieResult<
  ILandmarkWeightNormalizationResult,
  IAutoMovieRecoveryError.IUndecided,
  ILandmarkWeightNormalizationResult
> {
  const targetScale: number = input.targetScale ?? 25_000;
  const power: number = input.power ?? 0.25;
  const minDiagSq: number = input.minDiagSq ?? 1e-6;
  const count: number = input.weights.length;
  const normalized: Float64Array = new Float64Array(count);

  if (
    targetScale <= 0 ||
    power < 0 ||
    minDiagSq <= 0 ||
    input.points2d.length !== 2 * count
  )
    return {
      success: false,
      value: { normalized, validCount: 0, diagSq: 0, degenerate: true },
      errors: [
        {
          domain: "recovery",
          kind: "undecided",
          severity: "error",
          path: "$input",
          value: {
            termination: "invalidInput",
            bound: minDiagSq,
            unit: "px^2",
          },
          expected: "Positive targetScale, nonnegative power, positive minDiagSq, and 2 * L coordinates.",
          reason: "Landmark weight normalization parameters or array lengths are invalid.",
          fix: "Supply matching 2D coordinates and weights with positive targetScale and minDiagSq.",
        },
      ],
    };

  const validIndices: number[] = [];
  const validWeights: number[] = [];
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;

  for (let i: number = 0; i < count; ++i) {
    const x: number = input.points2d[2 * i]!;
    const y: number = input.points2d[2 * i + 1]!;
    const w: number = input.weights[i]!;
    if (
      Math.abs(x) < Infinity &&
      Math.abs(y) < Infinity &&
      w >= MIN_NORMAL_F32 &&
      w < Infinity
    ) {
      validIndices.push(i);
      validWeights.push(w);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  const validCount: number = validIndices.length;
  if (validCount === 0) {
    const value: ILandmarkWeightNormalizationResult = {
      normalized,
      validCount: 0,
      diagSq: 0,
      degenerate: true,
    };
    return {
      success: false,
      value,
      errors: [
        {
          domain: "recovery",
          kind: "undecided",
          severity: "error",
          path: "$input.weights",
          value: {
            termination: "missingEvidence",
            required: 1,
            limit: 0,
            unit: "landmarks",
          },
          expected: "At least one landmark with representable coordinates and a normal positive weight.",
          reason: "No valid landmarks remain for weight normalization.",
          fix: "Provide valid 2D landmark coordinates with positive normal weights.",
        },
      ],
    };
  }

  const dx: number = maxX - minX;
  const dy: number = maxY - minY;
  const diagSq: number = dx * dx + dy * dy;
  // Detects overflow or degeneracy of the 2D bounding-box squared diagonal.
  if (diagSq <= minDiagSq || diagSq === Infinity) {
    const value: ILandmarkWeightNormalizationResult = {
      normalized,
      validCount,
      diagSq,
      degenerate: true,
    };
    return {
      success: false,
      value,
      errors: [
        {
          domain: "recovery",
          kind: "undecided",
          severity: "error",
          path: "$input.points2d",
          value: {
            termination: "singular",
            residual: diagSq,
            bound: minDiagSq,
            unit: "px^2",
          },
          expected: `A nondegenerate landmark bounding-box squared diagonal exceeding ${minDiagSq} px^2.`,
          reason: "Valid landmarks span a degenerate or overflowed 2D bounding box.",
          fix: "Provide separated 2D landmarks across the face or body view.",
        },
      ],
    };
  }

  // Overflow-safe arithmetic median in log space (landmark_weights.py:394-404):
  // log((w_lo + w_hi) / 2) = log(w_hi) + log(0.5 * (1 + w_lo / w_hi)).
  validWeights.sort((a: number, b: number): number => a - b);
  const wLo: number = validWeights[Math.floor((validCount - 1) / 2)]!;
  const wHi: number = validWeights[Math.floor(validCount / 2)]!;
  const logMedian: number = Math.log(wHi) + Math.log(0.5 * (1 + wLo / wHi));
  const logScale: number = Math.log(targetScale) - Math.log(diagSq);

  for (const i of validIndices) {
    const logNormalized: number =
      logScale + power * (Math.log(input.weights[i]!) - logMedian);
    const scaled: number = Math.exp(logNormalized);
    // Detects overflow of this operation's own exponential scaling.
    if (scaled === Infinity) {
      normalized.fill(0);
      const value: ILandmarkWeightNormalizationResult = {
        normalized,
        validCount,
        diagSq,
        degenerate: true,
      };
      return {
        success: false,
        value,
        errors: [
          {
            domain: "recovery",
            kind: "undecided",
            severity: "error",
            path: `$input.weights[${i}]`,
            value: {
              termination: "nonfinite",
              bound: targetScale,
              unit: "px^-2",
            },
            expected: "Representable normalized landmark weights.",
            reason: "Normalized landmark weight overflowed binary64.",
            fix: "Check targetScale, power and bounding-box scale.",
          },
        ],
      };
    }
    normalized[i] = scaled;
  }

  return {
    success: true,
    value: {
      normalized,
      validCount,
      diagSq,
      degenerate: false,
    },
  };
}
