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
 * when the updated tight bounds remain inside the leaf's existing fat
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
  replacement: Bounds | Float64Array | null,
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
  // Extend only escaping leaves, by two more steps of the last outward motion.
  if (replacement instanceof Float64Array)
    return insertDynamicAabbLeaf(
      tree,
      -extend(-tight.minX, -replacement[0]!),
      -extend(-tight.minY, -replacement[1]!),
      -extend(-tight.minZ, -replacement[2]!),
      extend(tight.maxX, replacement[3]!),
      extend(tight.maxY, replacement[4]!),
      extend(tight.maxZ, replacement[5]!),
      proxyId,
    );
  const fat: Bounds = replacement ?? tight;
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

/** Equal infinite faces have no displacement. */
function extend(current: number, before: number): number {
  return current > before ? current + 2 * (current - before) : current;
}

type Bounds = Pick<
  IDynamicAabbNode,
  "minX" | "minY" | "minZ" | "maxX" | "maxY" | "maxZ"
>;
