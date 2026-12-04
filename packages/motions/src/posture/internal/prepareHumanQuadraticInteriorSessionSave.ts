import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type { IHumanQuadraticInteriorSessionPoint } from "./IHumanQuadraticInteriorSessionPoint";

/*
 * Save a converged point in the program's own units.
 * Parameter s: The scaled program it was solved on.
 * Returns: The reader of the point from the scaled variables, slacks,
 * multipliers, excesses and excess multipliers.
 */
export function prepareHumanQuadraticInteriorSessionSave(
  { n, d, e: rowScale, c }: IHumanQuadraticBandScaled,
): (
  x: Float64Array,
  t: Float64Array,
  lambda: Float64Array,
  e: Float64Array,
  nu: Float64Array,
) => IHumanQuadraticInteriorSessionPoint {
  return (
    x: Float64Array,
    t: Float64Array,
    lambda: Float64Array,
    e: Float64Array,
    nu: Float64Array,
  ): IHumanQuadraticInteriorSessionPoint => {
    const out: IHumanQuadraticInteriorSessionPoint = {
      x: new Float64Array(n),
      t: new Float64Array(t.length),
      lambda: new Float64Array(t.length),
      e: new Float64Array(t.length),
      nu: new Float64Array(t.length),
    };
    for (let i: number = 0; i < n; ++i) out.x[i] = d[i]! * x[i]!;
    for (let j: number = 0; j < t.length; ++j) {
      const scale: number = rowScale[j >> 1]!;
      out.t[j] = t[j]! / scale;
      out.e[j] = e[j]! / scale;
      out.lambda[j] = (scale * lambda[j]!) / c;
      out.nu[j] = (scale * nu[j]!) / c;
    }
    return out;
  };
}
