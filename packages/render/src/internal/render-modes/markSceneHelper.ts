import type * as THREE from "three";

import { SCENE_HELPER_LAYER } from "./SCENE_HELPER_LAYER";

/** Mark an object and everything beneath it as scene helpers. */
export function markSceneHelper(object: THREE.Object3D): void {
  object.traverse((descendant: THREE.Object3D): void => {
    descendant.layers.enable(SCENE_HELPER_LAYER);
  });
}
