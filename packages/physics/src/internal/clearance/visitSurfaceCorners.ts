import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";

/**
 * Visit the corners of the triangles of a tree that may lie within a ball in the same frame, in their order.
 *
 * @param centre Centre of the ball.
 * @param visit Takes the first number of a corner behind the nodes of the tree.
 */
export function visitSurfaceCorners(
  tree: Float64Array,
  centre: Float64Array,
  radius: number,
  visit: (at: number) => void,
  stack: number[] = [],
): void {
  const x: number = centre[0]!;
  const y: number = centre[1]!;
  const z: number = centre[2]!;
  const radiusSq: number = radius * radius;
  let top: number = 1;
  stack[0] = 0;
  while (top > 0) {
    const node: number = stack[--top]!;
    const from: number = SURFACE_TREE_HEADER + 8 * node;
    const dx: number = Math.max(tree[from]! - x, 0, x - tree[from + 3]!);
    const dy: number = Math.max(tree[from + 1]! - y, 0, y - tree[from + 4]!);
    const dz: number = Math.max(tree[from + 2]! - z, 0, z - tree[from + 5]!);
    if (dx * dx + dy * dy + dz * dz > radiusSq) continue;
    const count: number = tree[from + 7]!;
    const first: number = tree[from + 6]!;
    if (count > 0)
      for (let at: number = 9 * first; at < 9 * (first + count); at += 3)
        visit(at);
    else if (first > node) {
      stack[top++] = first;
      stack[top++] = node + 1;
    }
  }
}
