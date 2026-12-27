import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

/** Write the ball around the box of the first node into the header of a tree. */
export function encloseSurfaceTree(tree: Float64Array): void {
  let square: number = 0;
  for (let axis: number = 0; axis < 3; ++axis) {
    const low: number = tree[SURFACE_TREE_HEADER +
      axis]!, high: number = tree[SURFACE_TREE_HEADER +
      3 +
      axis]!;
    const half: number = (high - low) / 2;
    tree[1 + axis] = (low + high) / 2;
    square += half * half;
  }
  tree[4] = Math.sqrt(square);
}
