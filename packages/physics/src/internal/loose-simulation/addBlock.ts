import type { ILooseSystem } from "./ILooseSystem";

/**
 * Add a block to the system, times a factor. A node of -1 is led and takes none.
 *
 * @param block The numbers row by row, as many as both nodes have unknowns.
 */
export function addBlock(
  { elimination: { sizes, offsets }, values }: ILooseSystem,
  row: number,
  column: number,
  block: ArrayLike<number>,
  factor: number,
): void {
  if (row < 0 || column < 0) return;
  const at: number = offsets.get(row * sizes.length + column)!;
  for (let k: number = 0; k < sizes[row] * sizes[column]; ++k)
    values[at +
    k] += factor * block[k];
}
