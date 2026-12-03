import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/*
 * The converged iterate in the problem's own units: `x = D x`, each row's
 * value `E^-1 (a.x)`, a hard row's held within its interval, and its
 * multiplier `E (lambda_upper - lambda_lower) / c`, the sign the OSQP solve's
 * multipliers have.
 * Parameter s: The scaled program.
 * Returns: The reader of the state from the scaled variables, row values and
 * multipliers.
 */
export function prepareHumanQuadraticInteriorSessionUnscaled(
  { n, m, d, e, c, lo, hi, weight }: IHumanQuadraticBandScaled,
): (
  x: Float64Array,
  value: Float64Array,
  lambda: Float64Array,
) => IAutoMovieMotionHumanQuadraticProgram.IState {
  return (
    x: Float64Array,
    value: Float64Array,
    lambda: Float64Array,
  ): IAutoMovieMotionHumanQuadraticProgram.IState => {
    const out: IAutoMovieMotionHumanQuadraticProgram.IState = {
      x: new Float64Array(n),
      z: new Float64Array(m),
      y: new Float64Array(m),
      status: "solved",
    };
    for (let i: number = 0; i < n; ++i) out.x[i] = d[i]! * x[i]!;
    for (let r: number = 0; r < m; ++r) {
      const held: number =
        weight[r]! < 0
          ? Math.min(hi[r]!, Math.max(lo[r]!, value[r]!))
          : value[r]!;
      out.z[r] = held / e[r]!;
      out.y[r] = (e[r]! * (lambda[2 * r]! - lambda[2 * r + 1]!)) / c;
    }
    return out;
  };
}
