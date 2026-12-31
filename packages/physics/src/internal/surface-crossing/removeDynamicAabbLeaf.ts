import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import { refitDynamicAabbTree } from "./refitDynamicAabbTree";

/**
 * Remove a leaf node from a dynamic AABB tree and tighten ancestor volumes.
 *
 * Adapted from Bullet3 `removeleaf` and `btDbvt::remove` (`d3afe76132fc`,
 * `src/BulletCollision/BroadphaseCollision/btDbvt.cpp:188-227,892-896`,
 * zlib license, Copyright (c) 2003-2009 Erwin Coumans, implementation by
 * Nathanael Presson).
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the removal of a leaf
 */
export function removeDynamicAabbLeaf(
  tree: IDynamicAabbTree,
  leaf: IDynamicAabbNode,
): void {
  --tree.leaves;
  if (leaf === tree.root) {
    tree.root = null;
    leaf.parent = null;
    return;
  }
  const parent: IDynamicAabbNode = leaf.parent!;
  const grandparent: IDynamicAabbNode | null = parent.parent;
  const sibling: IDynamicAabbNode =
    parent.left === leaf ? parent.right! : parent.left!;
  leaf.parent = null;
  parent.left = null;
  parent.right = null;
  parent.parent = null;
  if (grandparent === null) {
    tree.root = sibling;
    sibling.parent = null;
    return;
  }
  if (grandparent.left === parent) grandparent.left = sibling;
  else grandparent.right = sibling;
  sibling.parent = grandparent;

  refitDynamicAabbTree(tree, grandparent);
}
