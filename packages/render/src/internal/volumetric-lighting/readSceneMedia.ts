import type { IAutoMovieMedium } from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_MEDIA_KEY } from "./SCENE_MEDIA_KEY";

/** The media that `applySceneMedia` attached to a scene, empty in clear air. */
export function readSceneMedia(
  scene: THREE.Scene,
): readonly IAutoMovieMedium[] {
  return scene.userData[SCENE_MEDIA_KEY] ?? [];
}
