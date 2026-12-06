import type { ICollisionIdentity } from "./ICollisionIdentity";

/**
 * Identity pose of a shape placed directly by its collider pose.
 */
export const COLLISION_IDENTITY: ICollisionIdentity = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
