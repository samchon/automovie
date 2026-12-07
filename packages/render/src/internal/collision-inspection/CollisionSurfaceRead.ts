import type { IExhaustedCollisionSurface } from "./IExhaustedCollisionSurface";
import type { IPosedCollisionSurface } from "./IPosedCollisionSurface";
import type { IUnsupportedCollisionSurface } from "./IUnsupportedCollisionSurface";

/**
 * One lazy surface read: posed, unsupported, or out of vertex budget.
 */
export type CollisionSurfaceRead =
  | IPosedCollisionSurface
  | IUnsupportedCollisionSurface
  | IExhaustedCollisionSurface;
