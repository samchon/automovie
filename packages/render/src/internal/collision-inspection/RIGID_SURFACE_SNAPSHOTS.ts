import type { ICollisionPartSurface } from "./ICollisionPartSurface";
import type { IRigidSurfaceSnapshot } from "./IRigidSurfaceSnapshot";

/** Private rigid snapshot metadata attached to rigid part surfaces. */
export const RIGID_SURFACE_SNAPSHOTS: WeakMap<
  ICollisionPartSurface,
  IRigidSurfaceSnapshot
> = new WeakMap();
