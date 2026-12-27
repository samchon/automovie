import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";
import type { IRecoveryPhotoLensSample } from "./IRecoveryPhotoLensSample";
import { boundRecoveryPhotoSlope } from "./boundRecoveryPhotoSlope";
import { resolveRecoveryPhotoLensModel } from "./resolveRecoveryPhotoLensModel";
import { sampleRecoveryPhotoLens } from "./sampleRecoveryPhotoLens";

/**
 * Prepare a bounded inverse on the disk certified for one capture mode.
 *
 * The model bounds the slope s of its distortion F from below on the disk, so
 * F is injective there. Solve F(x) = y for the observed ray y by Newton steps.
 * Halve a step until it lowers the error. A trial outside the disk is moved to
 * its edge, and an exterior target finds no pixel of the original observation.
 * If an inverse exists in the disk, its error in pinhole pixels is
 * bounded in exact arithmetic by cond₂(K₂) / s times the forward
 * residual. K₂ is the two-axis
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
    ...source,
    matrix: [...source.matrix],
    distortion: source.distortion === null ? null : [...source.distortion],
  };
  const model: IRecoveryPhotoLensModel = resolveRecoveryPhotoLensModel(
    lens.distortion === null ? "pinhole" : (lens.model ?? "brown"),
  );
  const k: readonly number[] = lens.matrix;
  if (
    k.length !== 9 ||
    (lens.distortion ?? []).length !== model.coefficients.length ||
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
  const slope: number = boundRecoveryPhotoSlope(lens, radius);
  if (slope <= 0) return null;
  const step: typeof AutoMovieGeometryMath.adjacentFloat64 = AutoMovieGeometryMath.adjacentFloat64;
  function up(value: number): number {
    return value < Number.MAX_VALUE ? step(value, true) : Infinity;
  }
  // Triangle inequality on the diagonal and the shear applies to
  // both K₂ and its adjugate. Divide by each focal separately.
  const normBound: number = up(Math.max(k[0]!, k[4]!) + Math.abs(k[1]!));
  const condition: number = up(up(normBound / k[0]!) * up(normBound / k[4]!));
  const gain: number = up(condition / slope);
  // Detects arithmetic overflow in the upper condition bound.
  if (gain === Infinity) return null;
  const limit: number = step(tolerancePx / gain, false);
  if (limit <= 0) return null;
  // Use eight rounding units of trial headroom for division, scaling
  // and chart conversion. Always recheck the actual returned ray.
  const inside: number = radius * (1 - 8 * Number.EPSILON);
  // An oblique length can round down by up to three ulps. Project that
  // narrow band too, then certify the ray decoded from the returned pixel.
  // On either axis the absolute coordinate already gives the exact length.
  const certified: number = radius * (1 - 3 * Number.EPSILON);
  function withinDisk(x: number, y: number, norm: number): boolean {
    return norm <= (x === 0 || y === 0 ? radius : certified);
  }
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
    let least: number = Infinity;
    let fraction: number = 1;
    let from: AutoMovieVector2Tuple = [x, y];
    let move: AutoMovieVector2Tuple = [0, 0];
    for (let i: number = 0; i < maxIterations; i++) {
      const norm: number = AutoMovieGeometryMath.hypot(x, y);
      // Detects arithmetic overflow in the iterated normalized ray radius.
      if (norm === Infinity) return null;
      if (!withinDisk(x, y, norm)) {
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
      const encodedRadius: number = AutoMovieGeometryMath.hypot(x, y);
      if (!withinDisk(x, y, encodedRadius)) {
        // Detects arithmetic overflow in the round-tripped normalized radius.
        if (encodedRadius === Infinity) return null;
        continue;
      }
      sampleRecoveryPhotoLens(x, y, lens, scratch);
      const error: number = AutoMovieGeometryMath.hypot(
        scratch.pixel[0] - pixel[0],
        scratch.pixel[1] - pixel[1],
      );
      // Detects arithmetic overflow in the forward reprojection residual.
      if (error === Infinity) return null;
      if (error <= limit) return [px, py];
      if (error < least) {
        const [a, b, c, d] = model.differentiate(
          x,
          y,
          lens.distortion ?? [],
        ).ray;
        const determinant: number = a * d - b * c;
        const du: number = u - scratch.u;
        const dv: number = v - scratch.v;
        least = error;
        fraction = 1;
        from = [x, y];
        move =
          [(d * du - b * dv) / determinant, (a * dv - c * du) / determinant];
      } else fraction /= 2;
      x = from[0] + fraction * move[0];
      y = from[1] + fraction * move[1];
    }
    return null;
  };
}
