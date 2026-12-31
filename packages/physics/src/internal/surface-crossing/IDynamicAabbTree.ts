import type { IDynamicAabbNode } from "./IDynamicAabbNode";

/**
 * Dynamic bounding volume tree (`btDbvt`) for incremental 3D broadphase queries.
 *
 * Ported from Bullet3 `btDbvt` (`d3afe76132fc`,
 * `src/BulletCollision/BroadphaseCollision/btDbvt.h:228-325`, zlib license,
 * Copyright (c) 2003-2009 Erwin Coumans, implementation by Nathanael Presson).
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): its box tree
 */
export interface IDynamicAabbTree {
  root: IDynamicAabbNode | null;
  leaves: number;
  /** One update buffer, allocated only when an existing leaf moves. */
  tight?: Pick<IDynamicAabbNode, "minX" | "minY" | "minZ" | "maxX" | "maxY" | "maxZ">;
}
