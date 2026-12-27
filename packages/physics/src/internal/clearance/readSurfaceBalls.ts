import type { IClearanceWorkspace } from "./IClearanceWorkspace";

/**
 * Give the list of the balls around the boxes of a tree: centre and radius for each node.
 *
 * A negative radius is one that nobody has asked for yet. Every pair of nodes asks for two of
 * them, so whoever reads one first writes it here.
 */
export function readSurfaceBalls(
  { surfaceBalls }: Pick<IClearanceWorkspace, "surfaceBalls">,
  tree: Float64Array,
): Float64Array {
  let balls: Float64Array | undefined = surfaceBalls.get(tree);
  if (balls === undefined) {
    balls = new Float64Array(4 * tree[0]!).fill(-1);
    surfaceBalls.set(tree, balls);
  }
  return balls;
}
