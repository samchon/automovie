import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryPoseModelCreation,
  IAutoMovieRecoveryPoseResidualsLinearize,
} from "@automovie/interface";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Evaluate signed pixel Sampson residuals and their five-coordinate Jacobian
 * for ordered paired image points.
 */
export function linearizeRecoveryPoseResiduals(
  model: IAutoMovieRecoveryPoseModelCreation.IResult,
  first: readonly (readonly [number, number])[],
  second: readonly (readonly [number, number])[],
): IAutoMovieRecoveryPoseResidualsLinearize.IResult {
  if (first.length !== second.length || model.derivatives.length !== 5)
    throw new Error(
      "camera-refinement: paired points and five derivatives required",
    );
  const m: readonly number[] = model.matrix;
  const m0: number = m[0]!;
  const m1: number = m[1]!;
  const m2: number = m[2]!;
  const m3: number = m[3]!;
  const m4: number = m[4]!;
  const m5: number = m[5]!;
  const m6: number = m[6]!;
  const m7: number = m[7]!;
  const m8: number = m[8]!;
  const derivatives: readonly (readonly number[])[] = model.derivatives;
  const count: number = first.length;
  const residuals: number[] = new Array<number>(count);
  const jacobian: number[][] = new Array<number[]>(count);
  for (let at: number = 0; at < count; at++) {
    const p1: readonly [number, number] = first[at]!;
    const p2: readonly [number, number] = second[at]!;
    const x0: number = p1[0];
    const x1: number = p1[1];
    const y0: number = p2[0];
    const y1: number = p2[1];
    const l20: number = m0 * x0 + m1 * x1 + m2;
    const l21: number = m3 * x0 + m4 * x1 + m5;
    const l22: number = m6 * x0 + m7 * x1 + m8;
    const l10: number = m0 * y0 + m3 * y1 + m6;
    const l11: number = m1 * y0 + m4 * y1 + m7;
    const denominator: number = AutoMovieGeometryMath.hypot(l10, l11, l20, l21);
    const incidence: number = y0 * l20 + y1 * l21 + l22;
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      denominator <= 0 ||
      denominator === Infinity ||
      Math.abs(incidence) === Infinity
    )
      throw new RecoverySolverRefusal("nonfinite", "camera-refinement: undefined epipolar normal");
    const residual: number = incidence / denominator;
    const u10: number = l10 / denominator;
    const u11: number = l11 / denominator;
    const u20: number = l20 / denominator;
    const u21: number = l21 / denominator;
    const row: number[] = new Array<number>(5);
    for (let parameter: number = 0; parameter < 5; parameter++) {
      const d: readonly number[] = derivatives[parameter]!;
      const dl20: number = d[0]! * x0 + d[1]! * x1 + d[2]!;
      const dl21: number = d[3]! * x0 + d[4]! * x1 + d[5]!;
      const dl22: number = d[6]! * x0 + d[7]! * x1 + d[8]!;
      const dl10: number = d[0]! * y0 + d[3]! * y1 + d[6]!;
      const dl11: number = d[1]! * y0 + d[4]! * y1 + d[7]!;
      const de: number = y0 * dl20 + y1 * dl21 + dl22;
      const relativeNormDerivative: number =
        u10 * (dl10 / denominator) +
        u11 * (dl11 / denominator) +
        u20 * (dl20 / denominator) +
        u21 * (dl21 / denominator);
      row[parameter] = de / denominator - residual * relativeNormDerivative;
    }
    residuals[at] = residual;
    jacobian[at] = row;
  }
  return { residuals, jacobian };
}
