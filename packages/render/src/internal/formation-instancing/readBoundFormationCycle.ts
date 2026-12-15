import * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";

/**
 * Read the cycle bound by the Viewer formation owner, or null when absent.
 * The metadata is an internal typed handoff; arbitrary foreign userData
 * values are not structurally admitted by this lookup.
 */
export function readBoundFormationCycle(
  object: THREE.Object3D,
): IAutoMovieRenderFormationCycle | null {
  const cycle: IAutoMovieRenderFormationCycle | undefined =
    object.userData.automovieFormationCycle;
  return cycle ?? null;
}
