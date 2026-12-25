import type { IAutoMovieMedium } from "@automovie/interface";
import type * as THREE from "three";

import { applySceneMedia } from "../../internal/volumetric-lighting/applySceneMedia";

/** Public operations for Auto Movie Render Medium. */
export namespace AutoMovieRenderMedium {
  /**
   * Attach the media in a scene's air to a built `three.js` scene, or remove
   * them when nothing is declared.
   *
   * Exported, and separate from `buildScene`, for the reason `applySceneFog`
   * is: a production that assembles its own scene graph attaches the film's
   * media through this one call. A copy is stored under the scene's
   * `userData.automovieMedia`, and the film response stage draws it in the
   * linear beauty target. An empty list, absent or `null` draws clear air.
   */
  export function apply(
    scene: THREE.Scene,
    media: readonly IAutoMovieMedium[] | null | undefined,
  ): void {
    applySceneMedia(scene, media);
  }
}
