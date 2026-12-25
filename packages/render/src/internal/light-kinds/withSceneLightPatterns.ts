import type * as THREE from "three";

import { isPointLight } from "../three-kinds/isPointLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import type { ILightPatternStore } from "./ILightPatternStore";
import { LIGHT_PATTERN_SPEC_KEY } from "./LIGHT_PATTERN_SPEC_KEY";
import { attachSceneLightPatterns } from "./attachSceneLightPatterns";
import { createLightPatternStore } from "./createLightPatternStore";
import { readSceneLightPatterns } from "./readSceneLightPatterns";
import { syncSceneLightPatterns } from "./syncSceneLightPatterns";
import { withLightPatternStore } from "./withLightPatternStore";

/**
 * Synchronize every patterned light in `scene` into one shared
 * `ILightPatternStore` and activate it in `THREE.ShaderLib` for the duration
 * of `run(store)`.
 *
 * When `scene` already owns a store (e.g. from `buildScene`), that store is
 * synchronized and reused. When a caller built a `THREE.Scene` manually with
 * patterned lights, a temporary scoped store is bound for the call and disposed
 * cleanly in `finally`, leaving zero retained GPU resources or `ShaderLib`
 * references.
 */
export function withSceneLightPatterns<Result>(
  scene: THREE.Scene,
  run: (store: ILightPatternStore | undefined) => Result,
): Result {
  const existing: ILightPatternStore | undefined = readSceneLightPatterns(scene);
  if (existing !== undefined) {
    syncSceneLightPatterns(scene, existing);
    return withLightPatternStore(existing, (): Result => run(existing));
  }
  let hasPatterned: boolean = false;
  scene.traverse((object: THREE.Object3D): void => {
    if (hasPatterned) return;
    if (!isPointLight(object) && !isSpotLight(object)) return;
    if (
      (object as (THREE.PointLight | THREE.SpotLight) & {
        [LIGHT_PATTERN_SPEC_KEY]?: unknown;
      })[LIGHT_PATTERN_SPEC_KEY] !== undefined
    )
      hasPatterned = true;
  });
  if (!hasPatterned) return run(undefined);
  const scoped: ILightPatternStore = createLightPatternStore();
  attachSceneLightPatterns(scene, scoped);
  try {
    syncSceneLightPatterns(scene, scoped);
    return withLightPatternStore(scoped, (): Result => run(scoped));
  } finally {
    attachSceneLightPatterns(scene, undefined);
    scoped.dispose();
  }
}
