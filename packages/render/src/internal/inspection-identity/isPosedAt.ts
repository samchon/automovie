import type { ICollisionPartSurface } from "../collision-inspection/ICollisionPartSurface";
import type { ILayerState } from "./ILayerState";

/**
 * Whether a part's whole surface can be read as it was at the state's instant,
 * wherever the scene stands now.
 */
export function isPosedAt(state: ILayerState, part: string): boolean {
  const surface: ICollisionPartSurface | undefined =
    state.collected.surfaces.get(part);
  return (
    surface !== undefined &&
    surface.owns === undefined &&
    (surface.snapshot === true || state.posed.has(part))
  );
}
