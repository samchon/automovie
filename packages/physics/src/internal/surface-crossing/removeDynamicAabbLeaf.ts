import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";

/**
 * Remove a leaf node from a dynamic AABB tree and tighten ancestor volumes.
 *
 * Direct port of Bullet3 `removeleaf` and `btDbvt::remove` (`d3afe76132fc`,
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

  let ancestor: IDynamicAabbNode | null = grandparent;
  while (ancestor !== null) {
    const left: IDynamicAabbNode = ancestor.left!;
    const right: IDynamicAabbNode = ancestor.right!;
    const newMinX: number = Math.min(left.minX, right.minX);
    const newMinY: number = Math.min(left.minY, right.minY);
    const newMinZ: number = Math.min(left.minZ, right.minZ);
    const newMaxX: number = Math.max(left.maxX, right.maxX);
    const newMaxY: number = Math.max(left.maxY, right.maxY);
    const newMaxZ: number = Math.max(left.maxZ, right.maxZ);
    if (
      ancestor.minX === newMinX &&
      ancestor.minY === newMinY &&
      ancestor.minZ === newMinZ &&
      ancestor.maxX === newMaxX &&
      ancestor.maxY === newMaxY &&
      ancestor.maxZ === newMaxZ
    )
      break;
    ancestor.minX = newMinX;
    ancestor.minY = newMinY;
    ancestor.minZ = newMinZ;
    ancestor.maxX = newMaxX;
    ancestor.maxY = newMaxY;
    ancestor.maxZ = newMaxZ;
    ancestor = ancestor.parent;
  }
}
