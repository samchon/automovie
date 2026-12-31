import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { IBoxTree } from "./IBoxTree";

/**
 * Fit the nodes of a tree to its boxes where these are now. Any boxes serve, and a search is quick
 * while neighbours stay neighbours.
 *
 * @param tree Its nodes are written.
 * @param boxes As many as the tree was built over, in the same order.
 * @param changed Affected leaves and all their ancestors in ascending node order.
 */
export function refitBoxTree(
  { order, nodes, nexts, firsts, counts }: IBoxTree,
  boxes: Float64Array,
  changed?: readonly number[],
  work?: IAutoMovieWorkObserver,
): void {
  // A child stands behind its parent, so from the last node on every child is ready.
  for (let i: number = (changed?.length ?? nexts.length) - 1; i >= 0; --i) {
    const node = changed ? changed[i]! : i;
    let [x, y, z, u, v, w]: number[] = [
      Infinity,
      Infinity,
      Infinity,
      -Infinity,
      -Infinity,
      -Infinity,
    ];
    const first: number = firsts[node]!;
    work?.debit("operations", 1 + (first >= 0 ? counts[node]! : 2));
    const from: Float64Array = first >= 0 ? boxes : nodes;
    const end: number = first >= 0 ? first + counts[node]! : nexts[node]!;
    for (
      let next: number = first >= 0 ? first : node + 1;
      next < end;
      next = first >= 0 ? next + 1 : nexts[next]!
    ) {
      const at: number = 6 * (first >= 0 ? order[next]! : next);
      x = Math.min(x!, from[at]!);
      y = Math.min(y!, from[at + 1]!);
      z = Math.min(z!, from[at + 2]!);
      u = Math.max(u!, from[at + 3]!);
      v = Math.max(v!, from[at + 4]!);
      w = Math.max(w!, from[at + 5]!);
    }
    const own: number = 6 * node;
    nodes[own] = x!;
    nodes[own + 1] = y!;
    nodes[own + 2] = z!;
    nodes[own + 3] = u!;
    nodes[own + 4] = v!;
    nodes[own + 5] = w!;
  }
}
