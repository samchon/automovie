import { garmentPairBasis } from "./garmentPairBasis";

/** Write a pair's `u`, `w` and `v` from packed XYZ values. */
export function readGarmentPair(
  edges: boolean,
  vertices: readonly number[],
  values: ArrayLike<number>,
  out: Float64Array,
): void {
  const basis = edges ? garmentPairBasis.edges : garmentPairBasis.point;
  for (let k: number = 0; k < 3; ++k)
    for (let axis: number = 0; axis < 3; ++axis) {
      let sum: number = 0;
      for (let i: number = 0; i < 4; ++i) {
        const weight: number = basis[k]![i]!;
        if (weight) sum += weight * values[3 * vertices[i]! + axis]!;
      }
      out[3 * k + axis] = sum;
    }
}
