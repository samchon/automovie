import type { IDynamicAabbTree } from "./IDynamicAabbTree";
import type { IPersistentBodyProxy } from "./IPersistentBodyProxy";
import { insertDynamicAabbLeaf } from "./insertDynamicAabbLeaf";
import { updateDynamicAabbLeaf } from "./updateDynamicAabbLeaf";

/**
 * Put a proxy that just moved into the tree of moving parts, with room for the
 * same movement again.
 *
 * Every face of the padded box is carried on by {@link HELD_STEPS} times its
 * last movement when it moved outward, and by nothing when it moved inward or
 * rested. A fly gets a fly's margin and a truck a truck's, and a part whose
 * movement is not known yet gets none. The search filters its candidates by the
 * padded boxes themselves, so the room changes how often the tree is rebuilt
 * and never which pairs are found.
 *
 * Follows Bullet3 `btDbvt::update(leaf, volume, velocity, margin)`
 * (`d3afe76132fc`, `src/BulletCollision/BroadphaseCollision/btDbvt.cpp`, zlib
 * license), which expands a leaf along its predicted movement.
 *
 * @reference [Bullet](https://github.com/bulletphysics/bullet3): a leaf widened along
 * its movement
 * @param tree Tree of moving parts. A leaf the proxy holds belongs to it.
 * @param proxy The proxy at its new placement.
 * @param previous Its padded bounds one step earlier as `minX, minY, minZ,
 *   maxX, maxY, maxZ`, or `null` when it had none.
 */
export function placeMovingProxyLeaf(
  tree: IDynamicAabbTree,
  proxy: IPersistentBodyProxy,
  previous: ArrayLike<number> | null,
): void {
  const room = (now: number, face: number, side: -1 | 1): number =>
    previous === null
      ? now
      : now + side * HELD_STEPS * Math.max(0, side * (now - previous[face]!));
  const minX: number = room(proxy.padMinX, 0, -1);
  const minY: number = room(proxy.padMinY, 1, -1);
  const minZ: number = room(proxy.padMinZ, 2, -1);
  const maxX: number = room(proxy.padMaxX, 3, 1);
  const maxY: number = room(proxy.padMaxY, 4, 1);
  const maxZ: number = room(proxy.padMaxZ, 5, 1);
  proxy.leaf =
    proxy.leaf === null
      ? insertDynamicAabbLeaf(
          tree,
          minX,
          minY,
          minZ,
          maxX,
          maxY,
          maxZ,
          proxy.index,
        )
      : updateDynamicAabbLeaf(
          tree,
          proxy.leaf,
          {
            minX: proxy.padMinX,
            minY: proxy.padMinY,
            minZ: proxy.padMinZ,
            maxX: proxy.padMaxX,
            maxY: proxy.padMaxY,
            maxZ: proxy.padMaxZ,
          },
          { minX, minY, minZ, maxX, maxY, maxZ },
        );
}

/** Steps of steady movement a leaf holds before it is replaced. Speed only. */
const HELD_STEPS: number = 2;
