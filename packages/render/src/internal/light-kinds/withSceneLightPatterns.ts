import type * as THREE from "three";

import type { ILightPatternStore } from "./ILightPatternStore";
import type { IPatternedLight } from "./IPatternedLight";
import { attachSceneLightPatterns } from "./attachSceneLightPatterns";
import { createLightPatternStore } from "./createLightPatternStore";
import { listPatternedLights } from "./listPatternedLights";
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
  const existing: ILightPatternStore | undefined = readSceneLightPatterns(
    scene,
  );
  const lights: readonly IPatternedLight[] = listPatternedLights(scene);
  if (existing !== undefined) {
    syncSceneLightPatterns(lights, existing);
    return withLightPatternStore(existing, (): Result => run(existing));
  }
  if (lights.length === 0) return run(undefined);
  const scoped: ILightPatternStore = createLightPatternStore();
  attachSceneLightPatterns(scene, scoped);
  try {
    syncSceneLightPatterns(lights, scoped);
    return withLightPatternStore(scoped, (): Result => run(scoped));
  } finally {
    attachSceneLightPatterns(scene, undefined);
    scoped.dispose();
  }
}
