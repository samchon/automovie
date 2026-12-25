import type * as THREE from "three";

import { isPointLight } from "../three-kinds/isPointLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import type { ILightPatternSpec } from "./ILightPatternSpec";
import type { ILightPatternStore } from "./ILightPatternStore";
import { LIGHT_PATTERN_SPEC_KEY } from "./LIGHT_PATTERN_SPEC_KEY";

/**
 * Synchronize every patterned point and spot light under `root` (both scene
 * lights and model-mounted lights) into one shared `ILightPatternStore`,
 * releasing any slots whose holders are no longer under `root` or no longer
 * carry a pattern.
 */
export function syncSceneLightPatterns(
  root: THREE.Object3D,
  store: ILightPatternStore,
): void {
  const active: Set<THREE.PointLight | THREE.SpotLight> = new Set();
  const entries: {
    readonly light: THREE.PointLight | THREE.SpotLight;
    readonly spec: ILightPatternSpec;
  }[] = [];
  root.traverse((object: THREE.Object3D): void => {
    if (!isPointLight(object) && !isSpotLight(object)) return;
    const spec: ILightPatternSpec | undefined = (
      object as (THREE.PointLight | THREE.SpotLight) & {
        [LIGHT_PATTERN_SPEC_KEY]?: ILightPatternSpec;
      }
    )[LIGHT_PATTERN_SPEC_KEY];
    if (spec === undefined) return;
    active.add(object);
    entries.push({ light: object, spec });
  });
  for (let i: number = 0; i < store.holders.length; ++i) {
    const holder: THREE.Light | null = store.holders[i]!;
    if (
      holder !== null &&
      (isPointLight(holder) || isSpotLight(holder)) &&
      !active.has(holder)
    )
      store.bind(holder, {}, Math.PI);
  }
  for (let i: number = 0; i < entries.length; ++i) {
    const { light, spec } = entries[i]!;
    store.bind(light, spec.pattern, spec.reach);
  }
}
