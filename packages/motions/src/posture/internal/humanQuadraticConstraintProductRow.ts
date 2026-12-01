import type { IHumanQuadraticBandScaled } from "./HumanQuadraticBand";

/*
 * One constraint row's `(A x)[row]`, scattering `multiplier` times the same
 * row into `transpose` as `Aᵀ y` accumulates. Polish and residual checks
 * share this fused pass; each entry's dot term and scatter keep the stored
 * order, so both callers keep their former bits.
 * Parameter s: Read-only scaled rows with their singleton shortcut.
 * Parameter row: The constraint row.
 * Parameter x: Current variable vector.
 * Parameter multiplier: The row's dual value y[row].
 * Parameter transpose: The `Aᵀ y` accumulator, updated in place.
 * Returns: The row's product with x.
 */
export function humanQuadraticConstraintProductRow(
  s: Pick<IHumanQuadraticBandScaled, "singleton" | "start" | "cols" | "vals">,
  row: number,
  x: Float64Array,
  multiplier: number,
  transpose: Float64Array,
): number {
  let value: number = 0;
  const single: number = s.singleton[row]!;
  if (single >= 0) {
    const column: number = s.cols[single]!;
    const coefficient: number = s.vals[single]!;
    value += coefficient * x[column]!;
    transpose[column] = transpose[column]! + coefficient * multiplier;
  } else {
    const end: number = s.start[row + 1]!;
    for (let entry: number = s.start[row]!; entry < end; ++entry) {
      const column: number = s.cols[entry]!;
      const coefficient: number = s.vals[entry]!;
      value += coefficient * x[column]!;
      transpose[column] = transpose[column]! + coefficient * multiplier;
    }
  }
  return value;
}
