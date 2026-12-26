import type * as THREE from "three";

import type { ILightPatternStore } from "./ILightPatternStore";
import { SCENE_LIGHT_PATTERNS_KEY } from "./SCENE_LIGHT_PATTERNS_KEY";

/**
 * Find the owned light-pattern store attached to `object` or its ancestor
 * scene, or `undefined` when none was installed on its scene graph.
 */
export function readSceneLightPatterns(
  object: THREE.Object3D,
): ILightPatternStore | undefined {
  let cursor: THREE.Object3D | null = object;
  while (cursor !== null) {
    const store: ILightPatternStore | undefined = (
      cursor as THREE.Object3D & { [SCENE_LIGHT_PATTERNS_KEY]?: ILightPatternStore }
    )[SCENE_LIGHT_PATTERNS_KEY];
    if (store !== undefined) return store;
    cursor = cursor.parent;
  }
  return undefined;
}
