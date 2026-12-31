import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";

/**
 * Visit every leaf proxy in `tree` whose AABB overlaps the query box.
 *
 * Iterative stack traversal ported from Bullet3 `btDbvt::collideTV`
 * (`d3afe76132fc`, `src/BulletCollision/BroadphaseCollision/btDbvt.h:998-1035`,
 * zlib license) and JoltPhysics `QuadTree::FindCollidingPairs` (`7f019b736a52`,
 * `Jolt/Physics/Collision/BroadPhase/QuadTree.cpp:1458-1517`, MIT license).
 * Reuses `stack` across calls. A callback can run another query on the
 * same tree. Each visit uses only the slots above its caller's frame. The
 * callback receives the leaf too, so it can compare the exact box kept there.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the traversal by a
 * stack
 * @reference [Jolt Physics](https://github.com/jrouwe/JoltPhysics): the stack kept
 * between queries
 */
export function queryDynamicAabbTree(
  tree: IDynamicAabbTree,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  stack: IDynamicAabbNode[],
  onLeaf: (proxyId: number, leaf: IDynamicAabbNode) => void,
): void {
  const root: IDynamicAabbNode | null = tree.root;
  if (root === null) return;
  const base = stack.length;
  let top = base;
  try {
    stack[top++] = root;
    while (top > base) {
      const node: IDynamicAabbNode = stack[--top]!;
      if (
        node.maxX < minX ||
        node.minX > maxX ||
        node.maxY < minY ||
        node.minY > maxY ||
        node.maxZ < minZ ||
        node.minZ > maxZ
      )
        continue;
      if (node.left === null) {
        onLeaf(node.proxyId, node);
      } else {
        stack[top++] = node.left;
        stack[top++] = node.right!;
      }
    }
  } finally {
    stack.length = base;
  }
}
