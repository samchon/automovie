import type * as THREE from "three";
import { AutoMovieRenderSceneRenderMode } from "../../scene/AutoMovieRenderSceneRenderMode";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import type { AutoMovieRenderSceneResource } from "../../scene/AutoMovieRenderSceneResource";
import { collectOwnedResources } from "./collectOwnedResources";

/**
 * Snapshot a built model subtree's owned resources and return its one-time
 * retirement.
 *
 * The snapshot is taken now, as {@link collectOwnedResources} without
 * textures, so shared asset and texture caches keep their own wrappers. Each
 * collected geometry, material, custom depth or distance material and
 * skeleton is disposed once even when meshes share it. A material swapped in
 * later, such as by inspection, belongs to whoever swapped it. Every resource
 * is attempted before failures are thrown together, and later calls rethrow
 * the first attempt's failure instead of retrying.
 *
 * @param group The subtree the caller built and owns.
 * @returns The idempotent retirement.
 */
export function createSceneSubtreeRetirement(group: THREE.Object3D): () => void {
  // The constructed model owns these resources even if an inspection later
  // substitutes a material or a disposal event changes the scene graph.
  const resources: readonly AutoMovieRenderSceneResource.IOwnedResource[] =
    collectOwnedResources(group);
  return AutoMovieRenderSceneRenderMode.restoreOnce((): void => {
    restoreRenderModeState(
      resources.map(
        (resource: AutoMovieRenderSceneResource.IOwnedResource): (() => void) =>
          (): void =>
            resource.dispose(),
      ),
    );
  });
}
