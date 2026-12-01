import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/*
 * The converged iterate in the problem's own units: `x = D x`, each row's
 * value `E^-1 (a.x)`, a hard row's held within its interval, and its
 * multiplier `E (lambda_upper - lambda_lower) / c`, the sign the OSQP solve's
 * multipliers have.
 * Parameter s: The scaled program.
 * Parameter x: The scaled variables.
 * Parameter value: The rows' scaled values.
 * Parameter lambda: The scaled multipliers.
 * Returns: The state.
 */
export function humanQuadraticInteriorSessionUnscaled(
  s: IHumanQuadraticBandScaled,
  x: Float64Array,
  value: Float64Array,
  lambda: Float64Array,
): IAutoMovieMotionHumanQuadraticProgram.IState {
  const out: IAutoMovieMotionHumanQuadraticProgram.IState = {
    x: new Float64Array(s.n),
    z: new Float64Array(s.m),
    y: new Float64Array(s.m),
    status: "solved",
  };
  for (let i: number = 0; i < s.n; ++i) out.x[i] = s.d[i]! * x[i]!;
  for (let r: number = 0; r < s.m; ++r) {
    const held: number =
      s.weight[r]! < 0
        ? Math.min(s.hi[r]!, Math.max(s.lo[r]!, value[r]!))
        : value[r]!;
    out.z[r] = held / s.e[r]!;
    out.y[r] = (s.e[r]! * (lambda[2 * r]! - lambda[2 * r + 1]!)) / s.c;
  }
  return out;
}
