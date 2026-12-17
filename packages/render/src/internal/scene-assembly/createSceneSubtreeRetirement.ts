import type * as THREE from "three";

import type { AutoMovieRenderSceneResource } from "../../scene/assembly/AutoMovieRenderSceneResource";
import { restoreRenderModeState } from "../render-modes/restoreRenderModeState";
import { restoreSceneRenderModeOnce } from "../render-modes/restoreSceneRenderModeOnce";
import { collectOwnedResources } from "./collectOwnedResources";

/**
 * Snapshot owned subtree resources for once-only retirement.
 *
 * Leave textures with their owners. Attempt all collected resources and rethrow
 * the stored failure on later calls.
 */
export function createSceneSubtreeRetirement(
  group: THREE.Object3D,
): () => void {
  // The constructed model owns these resources even if an inspection later
  // substitutes a material or a disposal event changes the scene graph.
  const resources: readonly AutoMovieRenderSceneResource.IOwnedResource[] =
    collectOwnedResources(group);
  return restoreSceneRenderModeOnce((): void => {
    restoreRenderModeState(
      resources.map(
        (resource: AutoMovieRenderSceneResource.IOwnedResource): (() => void) =>
          (): void =>
            resource.dispose(),
      ),
    );
  });
}
