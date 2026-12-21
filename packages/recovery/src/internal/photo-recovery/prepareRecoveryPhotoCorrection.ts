import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import type { IRecoveryPhotoLensSample } from "./IRecoveryPhotoLensSample";
import { boundRecoveryPhotoDistortion } from "./boundRecoveryPhotoDistortion";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";

/**
 * Prepare a bounded inverse on the disk certified for one capture mode.
 *
 * Write F(x) = x + d(x) for distortion in normalized coordinates. The
 * regularity check bounds the operator norm of d′ strictly below one.
 * Iterating y − d(x) for the observed ray y is a contraction there.
 * Euclidean projection onto the closed disk is nonexpansive and preserves
 * every in-domain solution. An exterior target can have a projected fixed
 * point. Check the projected pixel against the original observation.
 * If an inverse exists in the disk, its error in pinhole pixels is
 * bounded in exact arithmetic by cond₂(K₂) / (1 − L) times the forward
 * residual. L bounds the distortion perturbation. K₂ is the two-axis
 * linear chart. This numerical stopping test covers neither sensor
 * uncertainty nor floating-point errors of the model evaluation.
 *
 * @param source Forward calibration in the capture's pixel-centre chart.
 * @param radius Largest admitted normalized ray radius.
 * @param tolerancePx Positive threshold for both forward and inferred inverse errors.
 * @param maxIterations Positive ceiling on forward evaluations per pixel.
 * @returns A detached correction evaluator or null for an invalid domain.
 *   The evaluator returns null if it cannot verify the requested precision.
 */
export function prepareRecoveryPhotoCorrection(
  source: IRecoveryPhotoLens,
  radius: number,
  tolerancePx: number,
  maxIterations: number,
): ((pixel: Readonly<AutoMovieVector2Tuple>) => AutoMovieVector2Tuple | null) | null {
  const lens: IRecoveryPhotoLens = {
    matrix: [...source.matrix],
    distortion: source.distortion === null ? null : [...source.distortion],
  };
  const k: readonly number[] = lens.matrix;
  if (
    k.length !== 9 ||
    k[0]! <= 0 ||
    k[4]! <= 0 ||
    k[3] !== 0 ||
    k[6] !== 0 ||
    k[7] !== 0 ||
    k[8] !== 1 ||
    tolerancePx <= 0 ||
    !Number.isSafeInteger(maxIterations) ||
    maxIterations <= 0
  ) return null;
  const bound: number = boundRecoveryPhotoDistortion(lens, radius);
  if (bound >= 1) return null;
  const step: typeof AutoMovieGeometryMath.adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
  function up(value: number): number {
    return value < Number.MAX_VALUE ? step(value, true) : Infinity;
  }
  // Triangle inequality on the diagonal and the shear applies to
  // both K₂ and its adjugate. Divide by each focal separately.
  const normBound: number = up(Math.max(k[0]!, k[4]!) + Math.abs(k[1]!));
  const condition: number = up(up(normBound / k[0]!) * up(normBound / k[4]!));
  const gain: number = up(condition / step(1 - bound, false));
  // Detects arithmetic overflow in the upper condition bound.
  if (gain === Infinity) return null;
  const limit: number = step(tolerancePx / gain, false);
  if (limit <= 0) return null;
  // Use eight rounding units of trial headroom for division, scaling
  // and chart conversion. Always recheck the actual returned ray.
  const inside: number = radius * (1 - 8 * Number.EPSILON);
  const scratch: IRecoveryPhotoLensSample = sampleRecoveryPhotoLens(0, 0, lens);
  return function correct(
    pixel: Readonly<AutoMovieVector2Tuple>,
  ): AutoMovieVector2Tuple | null {
    const v: number = (pixel[1] - k[5]!) / k[4]!;
    const u: number = (pixel[0] - k[2]! - k[1]! * v) / k[0]!;
    let x: number = u;
    let y: number = v;
    let previousX: number = Infinity;
    let previousY: number = Infinity;
    for (let i: number = 0; i < maxIterations; i++) {
      const norm: number = Math.hypot(x, y);
      // Detects arithmetic overflow in the iterated normalized ray radius.
      if (norm === Infinity) return null;
      if (norm > radius) {
        x = (x / norm) * inside;
        y = (y / norm) * inside;
      } else if (lens.distortion === null) return [pixel[0], pixel[1]];
      const px: number = k[0]! * x + k[1]! * y + k[2]!;
      const py: number = k[4]! * y + k[5]!;
      if (px === previousX && py === previousY) return null;
      previousX = px;
      previousY = py;
      y = (py - k[5]!) / k[4]!;
      x = (px - k[2]! - k[1]! * y) / k[0]!;
      const encodedRadius: number = Math.hypot(x, y);
      if (encodedRadius > radius) {
        // Detects arithmetic overflow in the round-tripped normalized radius.
        if (encodedRadius === Infinity) return null;
        continue;
      }
      sampleRecoveryPhotoLens(x, y, lens, scratch);
      const error: number = Math.hypot(
        scratch.pixel[0] - pixel[0],
        scratch.pixel[1] - pixel[1],
      );
      // Detects arithmetic overflow in the forward reprojection residual.
      if (error === Infinity) return null;
      if (error <= limit) return [px, py];
      x = u - (scratch.u - x);
      y = v - (scratch.v - y);
    }
    return null;
  };
}
