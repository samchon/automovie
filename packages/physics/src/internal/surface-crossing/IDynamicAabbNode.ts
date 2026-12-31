/**
 * One leaf or internal node in a Bullet3-style dynamic AABB tree (`btDbvtNode`).
 *
 * Ported from Bullet3 `btDbvtNode` (`d3afe76132fc`,
 * `src/BulletCollision/BroadphaseCollision/btDbvt.h:180-191`, zlib license,
 * Copyright (c) 2003-2009 Erwin Coumans, implementation by Nathanael Presson).
 * Flat numeric bounds avoid per-node vector allocations during refitting and
 * overlap traversal.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): the node of its box
 * tree
 */
export interface IDynamicAabbNode {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  parent: IDynamicAabbNode | null;
  left: IDynamicAabbNode | null;
  right: IDynamicAabbNode | null;
  /** Longest path to a leaf, in edges. */
  height: number;
  /** Non-negative proxy index for a leaf node, or `-1` for an internal node. */
  proxyId: number;
  /** Optional exact 6-double tight bounds stored directly on a leaf to avoid Map lookups during visit. */
  exactBox?: Float64Array;
}
