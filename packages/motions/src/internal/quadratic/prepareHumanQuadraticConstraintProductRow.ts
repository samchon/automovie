import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/*
 * One constraint row's `(A x)[row]`, scattering `multiplier` times the same
 * row into `transpose` as `Aᵀ y` accumulates. Polish and residual checks
 * share this fused pass; each entry's dot term and scatter keep the stored
 * order, so both callers keep their former bits.
 * Parameter s: Read-only scaled rows with their singleton shortcut.
 * Parameter row: The constraint row.
 * Returns: The reader of the row's product with x, from the current variable
 * vector, the row's dual value y[row] and the `Aᵀ y` accumulator of this read,
 * updated in place.
 */
export function prepareHumanQuadraticConstraintProductRow(
  s: Pick<IHumanQuadraticBandScaled, "singleton" | "start" | "cols" | "vals">,
  row: number,
): (
  x: Float64Array,
  multiplier: number,
  transpose: Float64Array,
) => number {
  const single: number = s.singleton[row]!;
  if (single >= 0) {
    const column: number = s.cols[single]!;
    const coefficient: number = s.vals[single]!;
    return (
      x: Float64Array,
      multiplier: number,
      transpose: Float64Array,
    ): number => {
      transpose[column] = transpose[column]! + coefficient * multiplier;
      return 0 + coefficient * x[column]!;
    };
  }
  const { cols, vals } = s;
  const start: number = s.start[row]!;
  const end: number = s.start[row + 1]!;
  return (
    x: Float64Array,
    multiplier: number,
    transpose: Float64Array,
  ): number => {
    let value: number = 0;
    for (let entry: number = start; entry < end; ++entry) {
      const column: number = cols[entry]!;
      const coefficient: number = vals[entry]!;
      value += coefficient * x[column]!;
      transpose[column] = transpose[column]! + coefficient * multiplier;
    }
    return value;
  };
}
