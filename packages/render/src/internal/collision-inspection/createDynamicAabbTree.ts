import type { IDynamicAabbTree } from "./IDynamicAabbTree";

/**
 * Create an empty dynamic AABB tree (`btDbvt`).
 *
 * Ported from Bullet3 `btDbvt::btDbvt` (`d3afe76132fc`,
 * `src/BulletCollision/BroadphaseCollision/btDbvt.cpp:645-652`, zlib license).
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): its box tree
 */
export function createDynamicAabbTree(): IDynamicAabbTree {
  return { root: null, leaves: 0 };
}
