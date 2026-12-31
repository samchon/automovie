import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { upperHypot3 } from "./upperHypot3";
import { upperSum } from "./upperSum";

/** Write the ball around the box of the first node into the header of a tree. */
export function encloseSurfaceTree(tree: Float64Array): void {
  tree[4] = upperHypot3(span(0), span(1), span(2));

  function span(axis: number): number {
    const low = tree[SURFACE_TREE_HEADER + axis]!;
    const high = tree[SURFACE_TREE_HEADER + 3 + axis]!;
    // The stored midpoint can round toward either end of a narrow box.
    const centre = low === high ? low : low / 2 + high / 2;
    tree[1 + axis] = centre;
    return Math.max(upperSum(high, -centre), upperSum(centre, -low));
  }
}
