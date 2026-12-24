import type { IClothParent } from "./IClothParent";

/**
 * Read a row of values per particle on a cloth that has been cut since.
 *
 * @param width Values per particle.
 * @param parents Origin of each particle after those of the row, in order.
 */
export function expandClothParents(
  row: ArrayLike<number>,
  width: number,
  parents: readonly IClothParent[],
): Float64Array {
  const values: Float64Array = new Float64Array(
    row.length + width * parents.length,
  );
  values.set(row);
  for (const [i, parent] of parents.entries())
    for (const [particle, weight] of parent)
      for (let k: number = 0; k < width; ++k)
        values[row.length +
          width * i +
          k]! +=
          weight * values[width * particle +
          k]!;
  return values;
}
