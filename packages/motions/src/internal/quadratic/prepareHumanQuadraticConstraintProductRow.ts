import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";

/**
 * Prepare one constraint row's `(A x)[row]`, fused with its `Aᵀ y` scatter.
 *
 * The reader takes the variable vector, the row's dual value `y[row]` and the
 * `Aᵀ y` accumulator, which it updates in place. Polish and residual checks
 * share this pass; each entry's dot term and scatter keep the stored order,
 * so both callers keep their former bits.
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
