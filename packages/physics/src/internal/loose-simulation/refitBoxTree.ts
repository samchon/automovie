import type { IBoxTree } from "./IBoxTree";

/**
 * Fit the nodes of a tree to its boxes where these are now. Any boxes serve, and a search is quick
 * while neighbours stay neighbours.
 *
 * @param tree Its nodes are written.
 * @param boxes As many as the tree was built over, in the same order.
 */
export function refitBoxTree(
  { order, nodes, nexts, firsts, counts }: IBoxTree,
  boxes: Float64Array,
): void {
  function take(node: number, from: Float64Array, box: number): void {
    for (let axis: number = 0; axis < 3; ++axis) {
      nodes[6 * node +
        axis] =
        Math.min(nodes[6 * node + axis], from[6 * box + axis]);
      nodes[6 * node +
        3 +
        axis] =
        Math.max(nodes[6 * node + 3 + axis], from[6 * box + 3 + axis]);
    }
  }
  // A child stands behind its parent, so from the last node on every child is ready.
  for (let node: number = nexts.length - 1; node >= 0; --node) {
    nodes.fill(Infinity, 6 * node, 6 * node + 3);
    nodes.fill(-Infinity, 6 * node + 3, 6 * node + 6);
    if (firsts[node] >= 0)
      for (
      let place: number = firsts[node];
      place < firsts[node] + counts[node];
      ++place
    )
      take(node, boxes, order[place]);
    else for (
      let child: number = node +
      1;
      child < nexts[node];
      child = nexts[child]
    )
      take(node, nodes, child);
  }
}
