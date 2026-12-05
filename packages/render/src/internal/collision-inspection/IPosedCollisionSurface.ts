import type { ICollisionSurface } from "./ICollisionSurface";

/**
 * A surface posed at the current placement.
 */
export interface IPosedCollisionSurface {
  readonly success: true;
  readonly surface: ICollisionSurface;
}
