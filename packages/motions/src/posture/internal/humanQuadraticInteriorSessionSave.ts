import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";
import type { IHumanQuadraticInteriorSessionPoint } from "./IHumanQuadraticInteriorSessionPoint";

/*
 * Save a converged point in the program's own units.
 * Parameter s: The scaled program it was solved on.
 * Parameter x: The scaled variables.
 * Parameter t: The scaled slacks.
 * Parameter lambda: The scaled multipliers.
 * Parameter e: The scaled excesses.
 * Parameter nu: The scaled excess multipliers.
 * Returns: The point.
 */
export function humanQuadraticInteriorSessionSave(
  s: IHumanQuadraticBandScaled,
  x: Float64Array,
  t: Float64Array,
  lambda: Float64Array,
  e: Float64Array,
  nu: Float64Array,
): IHumanQuadraticInteriorSessionPoint {
  const out: IHumanQuadraticInteriorSessionPoint = {
    x: new Float64Array(s.n),
    t: new Float64Array(t.length),
    lambda: new Float64Array(t.length),
    e: new Float64Array(t.length),
    nu: new Float64Array(t.length),
  };
  for (let i: number = 0; i < s.n; ++i) out.x[i] = s.d[i]! * x[i]!;
  for (let j: number = 0; j < t.length; ++j) {
    const scale: number = s.e[j >> 1]!;
    out.t[j] = t[j]! / scale;
    out.e[j] = e[j]! / scale;
    out.lambda[j] = (scale * lambda[j]!) / s.c;
    out.nu[j] = (scale * nu[j]!) / s.c;
  }
  return out;
}
