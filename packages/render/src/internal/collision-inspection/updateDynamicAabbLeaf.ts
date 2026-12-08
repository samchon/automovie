import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import { insertDynamicAabbLeaf } from "./insertDynamicAabbLeaf";
import { removeDynamicAabbLeaf } from "./removeDynamicAabbLeaf";

/**
 * Update a leaf's AABB in a dynamic AABB tree with optional fat-box hysteresis.
 *
 * Ports Bullet3 `btDbvt::update(leaf, volume, margin)` (`d3afe76132fc`,
 * `src/BulletCollision/BroadphaseCollision/btDbvt.cpp:855-872`, zlib license,
 * Copyright (c) 2003-2009 Erwin Coumans, implementation by Nathanael Presson):
 * when the updated tight bounds remain strictly inside the leaf's existing fat
 * volume, tree topology is left untouched and the existing leaf is returned;
 * otherwise the leaf is reinserted with `margin` padding around the new bounds.
 */
export function updateDynamicAabbLeaf(
  tree: IDynamicAabbTree,
  leaf: IDynamicAabbNode,
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  margin: number,
): IDynamicAabbNode {
  if (
    leaf.minX <= minX &&
    leaf.minY <= minY &&
    leaf.minZ <= minZ &&
    leaf.maxX >= maxX &&
    leaf.maxY >= maxY &&
    leaf.maxZ >= maxZ
  )
    return leaf;
  const proxyId: number = leaf.proxyId;
  removeDynamicAabbLeaf(tree, leaf);
  return insertDynamicAabbLeaf(
    tree,
    minX - margin,
    minY - margin,
    minZ - margin,
    maxX + margin,
    maxY + margin,
    maxZ + margin,
    proxyId,
  );
}
