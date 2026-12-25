import * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";

/**
 * Read the cycle bound by the Viewer formation owner, or null when absent.
 * The metadata is an internal typed handoff; arbitrary foreign userData
 * values are not structurally admitted by this lookup.
 */
export function readBoundFormationClip(
  object: THREE.Object3D,
): IAutoMovieRenderFormationClip | null {
  const cycle: IAutoMovieRenderFormationClip | undefined =
    object.userData.automovieFormationClip;
  return cycle ?? null;
}
