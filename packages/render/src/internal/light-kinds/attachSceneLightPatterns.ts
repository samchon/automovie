import type * as THREE from "three";

import type { ILightPatternStore } from "./ILightPatternStore";
import { SCENE_LIGHT_PATTERNS_KEY } from "./SCENE_LIGHT_PATTERNS_KEY";

/**
 * Attach or detach an owned `ILightPatternStore` on a `THREE.Object3D` via a
 * non-enumerable symbol property so `Object3D.copy` / `JSON.stringify(userData)`
 * never encounters a circular reference.
 */
export function attachSceneLightPatterns(
  object: THREE.Object3D,
  store: ILightPatternStore | undefined,
): void {
  const host: { [SCENE_LIGHT_PATTERNS_KEY]?: ILightPatternStore } =
    object as THREE.Object3D & { [SCENE_LIGHT_PATTERNS_KEY]?: ILightPatternStore };
  if (store === undefined) {
    delete host[SCENE_LIGHT_PATTERNS_KEY];
  } else {
    Object.defineProperty(host, SCENE_LIGHT_PATTERNS_KEY, {
      value: store,
      configurable: true,
      writable: true,
      enumerable: false,
    });
  }
}
