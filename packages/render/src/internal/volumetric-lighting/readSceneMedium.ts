import type { IAutoMovieMedium } from "@automovie/interface";
import type * as THREE from "three";

import { SCENE_MEDIUM_KEY } from "./SCENE_MEDIUM_KEY";

/**
 * The physical haze `applySceneMedium` attached to a scene, or null when it
 * carries none.
 */
export function readSceneMedium(scene: THREE.Scene): IAutoMovieMedium | null {
  return scene.userData[SCENE_MEDIUM_KEY] ?? null;
}
