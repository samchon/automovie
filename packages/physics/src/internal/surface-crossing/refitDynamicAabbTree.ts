import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";

/**
 * Refit the path from a changed branch. A row of successively nearer
 * neighbours would otherwise make one more level for every new box.
 * Rotate only branches, keeping the leaf handles and their relative order.
 * Even when the bounds are unchanged, the height can have changed.
 *
 * @reference [Erin Catto](https://box2d.org/posts/2014/08/balancing-dynamic-trees/):
 *   balance moving box trees on insertion and removal.
 * @reference [Cornell CS 312](https://www.cs.cornell.edu/courses/cs312/2007fa/lectures/lec14.html):
 *   single and double AVL rotations by subtree height.
 */
export function refitDynamicAabbTree(
  tree: IDynamicAabbTree,
  branch: IDynamicAabbNode,
): void {
  let node: IDynamicAabbNode | null = branch;
  while (node !== null) {
    const left: IDynamicAabbNode = node.left!;
    const right: IDynamicAabbNode = node.right!;
    if (left.height > right.height + 1) {
      if (left.right!.height > left.left!.height) promote(tree, left, "right");
      node = promote(tree, node, "left");
    } else if (right.height > left.height + 1) {
      if (right.left!.height > right.right!.height) promote(tree, right, "left");
      node = promote(tree, node, "right");
    } else if (!refit(node)) break;
    node = node.parent;
  }
}

/** Raise the taller child, leaving its inner subtree beside the old root. */
function promote(
  tree: IDynamicAabbTree,
  root: IDynamicAabbNode,
  side: "left" | "right",
): IDynamicAabbNode {
  const other = side === "left" ? "right" : "left";
  const child = root[side]!;
  const inner = child[other]!;
  const parent = root.parent;
  if (!parent) tree.root = child;
  else if (parent.left === root) parent.left = child;
  else parent.right = child;
  child.parent = parent;
  child[other] = root;
  root.parent = child;
  root[side] = inner;
  inner.parent = root;
  refit(root);
  refit(child);
  return child;
}

/** Whether an ancestor can see any change to this subtree. */
function refit(node: IDynamicAabbNode): boolean {
  const left = node.left!;
  const right = node.right!;
  const height = 1 + Math.max(left.height, right.height);
  const minX = Math.min(left.minX, right.minX);
  const minY = Math.min(left.minY, right.minY);
  const minZ = Math.min(left.minZ, right.minZ);
  const maxX = Math.max(left.maxX, right.maxX);
  const maxY = Math.max(left.maxY, right.maxY);
  const maxZ = Math.max(left.maxZ, right.maxZ);
  if (
    node.height === height &&
    node.minX === minX && node.minY === minY && node.minZ === minZ &&
    node.maxX === maxX && node.maxY === maxY && node.maxZ === maxZ
  ) return false;
  node.height = height;
  node.minX = minX;
  node.minY = minY;
  node.minZ = minZ;
  node.maxX = maxX;
  node.maxY = maxY;
  node.maxZ = maxZ;
  return true;
}
