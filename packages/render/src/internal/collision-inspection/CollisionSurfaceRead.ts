import type { IPosedCollisionSurface } from "./IPosedCollisionSurface";
import type { IUnsupportedCollisionSurface } from "./IUnsupportedCollisionSurface";
import type { IExhaustedCollisionSurface } from "./IExhaustedCollisionSurface";

/**
 * One lazy surface read: posed, unsupported, or out of vertex budget.
 */
export type CollisionSurfaceRead =
  | IPosedCollisionSurface
  | IUnsupportedCollisionSurface
  | IExhaustedCollisionSurface;
