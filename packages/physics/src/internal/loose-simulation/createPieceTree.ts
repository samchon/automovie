import type { ILooseWeave } from "./ILooseWeave";

/** Create an empty store for the boxes of some pieces of cords and the tree over them. */
export function createPieceTree(
  count: number,
): NonNullable<ILooseWeave["treeCache"]> {
  return { boxes: new Float64Array(6 * count), tree: null };
}
