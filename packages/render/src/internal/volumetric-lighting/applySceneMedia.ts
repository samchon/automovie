import type { IAutoMovieMedium } from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_MEDIA_KEY } from "./SCENE_MEDIA_KEY";

/**
 * Attach the media in a scene's air to a built `three.js` scene.
 *
 * An empty or absent list removes what is attached. Like `applySceneFog`, it
 * is separate from `buildScene` so a production that assembles its own scene
 * graph attaches the film's media with this one call. A copy is stored under
 * {@link SCENE_MEDIA_KEY}; the film response stage reads it with
 * `readSceneMedia` and draws it in the linear beauty target.
 */
export function applySceneMedia(
  scene: THREE.Scene,
  media: readonly IAutoMovieMedium[] | null | undefined,
): void {
  if (media === null || media === undefined || media.length === 0)
    delete scene.userData[SCENE_MEDIA_KEY];
  else scene.userData[SCENE_MEDIA_KEY] = structuredClone(media);
}
