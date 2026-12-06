import type { ICollisionPartSurface } from "../collision-inspection/ICollisionPartSurface";
import type { ILayerState } from "./ILayerState";

/**
 * Whether a part's drawn surface reads the same at any later placement: it has
 * none, or its surface was snapshotted at collection
 * (`ICollisionPartSurface.snapshot`).
 */
export function snapshot(state: ILayerState, part: string): boolean {
  const surface: ICollisionPartSurface | undefined =
    state.collected.surfaces.get(part);
  return surface === undefined || surface.snapshot === true;
}
