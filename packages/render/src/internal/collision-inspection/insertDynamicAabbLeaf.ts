import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";

/**
 * Insert a leaf node into a dynamic AABB tree and refit ancestor volumes.
 *
 * Direct port of Bullet3 `insertleaf` and `btDbvt::insert` (`d3afe76132fc`,
 * `src/BulletCollision/BroadphaseCollision/btDbvt.cpp:138-185,787-794`,
 * zlib license, Copyright (c) 2003-2009 Erwin Coumans, implementation by
 * Nathanael Presson).
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the insertion of a
 * leaf
 */
export function insertDynamicAabbLeaf(
  tree: IDynamicAabbTree,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  proxyId: number,
): IDynamicAabbNode {
  const leaf: IDynamicAabbNode = {
    minX,
    minY,
    minZ,
    maxX,
    maxY,
    maxZ,
    parent: null,
    left: null,
    right: null,
    proxyId,
  };
  ++tree.leaves;
  if (tree.root === null) {
    tree.root = leaf;
    return leaf;
  }
  let current: IDynamicAabbNode = tree.root;
  while (current.left !== null && current.right !== null) {
    const leftDist: number = proximity(
      minX,
      minY,
      minZ,
      maxX,
      maxY,
      maxZ,
      current.left,
    );
    const rightDist: number = proximity(
      minX,
      minY,
      minZ,
      maxX,
      maxY,
      maxZ,
      current.right,
    );
    current = leftDist < rightDist ? current.left : current.right;
  }
  const prev: IDynamicAabbNode | null = current.parent;
  const internal: IDynamicAabbNode = {
    minX: Math.min(minX, current.minX),
    minY: Math.min(minY, current.minY),
    minZ: Math.min(minZ, current.minZ),
    maxX: Math.max(maxX, current.maxX),
    maxY: Math.max(maxY, current.maxY),
    maxZ: Math.max(maxZ, current.maxZ),
    parent: prev,
    left: current,
    right: leaf,
    proxyId: -1,
  };
  current.parent = internal;
  leaf.parent = internal;
  if (prev === null) {
    tree.root = internal;
    return leaf;
  }
  if (prev.left === current) prev.left = internal;
  else prev.right = internal;

  let node: IDynamicAabbNode = internal;
  let ancestor: IDynamicAabbNode | null = prev;
  while (ancestor !== null) {
    if (
      ancestor.minX <= node.minX &&
      ancestor.minY <= node.minY &&
      ancestor.minZ <= node.minZ &&
      ancestor.maxX >= node.maxX &&
      ancestor.maxY >= node.maxY &&
      ancestor.maxZ >= node.maxZ
    )
      break;
    const left: IDynamicAabbNode = ancestor.left!;
    const right: IDynamicAabbNode = ancestor.right!;
    ancestor.minX = Math.min(left.minX, right.minX);
    ancestor.minY = Math.min(left.minY, right.minY);
    ancestor.minZ = Math.min(left.minZ, right.minZ);
    ancestor.maxX = Math.max(left.maxX, right.maxX);
    ancestor.maxY = Math.max(left.maxY, right.maxY);
    ancestor.maxZ = Math.max(left.maxZ, right.maxZ);
    node = ancestor;
    ancestor = ancestor.parent;
  }
  return leaf;
}

/**
 * Compute Manhattan proximity between two AABBs (`btDbvtAabbMm::Proximity`).
 */
function proximity(
  aMinX: number,
  aMinY: number,
  aMinZ: number,
  aMaxX: number,
  aMaxY: number,
  aMaxZ: number,
  b: IDynamicAabbNode,
): number {
  return (
    Math.abs(aMinX + aMaxX - (b.minX + b.maxX)) +
    Math.abs(aMinY + aMaxY - (b.minY + b.maxY)) +
    Math.abs(aMinZ + aMaxZ - (b.minZ + b.maxZ))
  );
}
