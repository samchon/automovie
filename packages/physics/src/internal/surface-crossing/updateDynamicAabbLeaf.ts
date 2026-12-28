import type { IDynamicAabbNode } from "./IDynamicAabbNode";
import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import { insertDynamicAabbLeaf } from "./insertDynamicAabbLeaf";
import { removeDynamicAabbLeaf } from "./removeDynamicAabbLeaf";

/**
 * Update a leaf's AABB in a dynamic AABB tree with fat-box hysteresis.
 *
 * Ports Bullet3 `btDbvt::update(leaf, volume, margin)` (`d3afe76132fc`,
 * `src/BulletCollision/BroadphaseCollision/btDbvt.cpp:855-872`, zlib license,
 * Copyright (c) 2003-2009 Erwin Coumans, implementation by Nathanael Presson):
 * when the updated tight bounds remain strictly inside the leaf's existing fat
 * volume, tree topology is left untouched and the existing leaf is returned;
 * otherwise the leaf is reinserted with the new fat volume.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): a leaf left while its
 * wide box still holds it
 */
export function updateDynamicAabbLeaf(
  tree: IDynamicAabbTree,
  leaf: IDynamicAabbNode,
  tight: Bounds,
  fat: Bounds,
): IDynamicAabbNode {
  if (
    leaf.minX <= tight.minX &&
    leaf.minY <= tight.minY &&
    leaf.minZ <= tight.minZ &&
    leaf.maxX >= tight.maxX &&
    leaf.maxY >= tight.maxY &&
    leaf.maxZ >= tight.maxZ
  )
    return leaf;
  const proxyId: number = leaf.proxyId;
  removeDynamicAabbLeaf(tree, leaf);
  return insertDynamicAabbLeaf(
    tree,
    fat.minX,
    fat.minY,
    fat.minZ,
    fat.maxX,
    fat.maxY,
    fat.maxZ,
    proxyId,
  );
}

type Bounds = Pick<
  IDynamicAabbNode,
  "minX" | "minY" | "minZ" | "maxX" | "maxY" | "maxZ"
>;
