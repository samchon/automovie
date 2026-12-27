import type * as THREE from "three";

import { isPointLight } from "../three-kinds/isPointLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import type { ILightPatternStore } from "./ILightPatternStore";
import type { IPatternedLight } from "./IPatternedLight";

/**
 * Synchronize the patterned lights of a scene into one shared
 * `ILightPatternStore`, releasing any slots whose holders are no longer among
 * them.
 */
export function syncSceneLightPatterns(
  lights: readonly IPatternedLight[],
  store: ILightPatternStore,
): void {
  const active: ReadonlySet<THREE.Light> = new Set(
    lights.map(({ light }: IPatternedLight): THREE.Light => light),
  );
  for (let i: number = 0; i < store.holders.length; ++i) {
    const holder: THREE.Light | null = store.holders[i]!;
    if (
      holder !== null &&
      (isPointLight(holder) || isSpotLight(holder)) &&
      !active.has(holder)
    )
      store.bind(holder, {}, Math.PI);
  }
  for (let i: number = 0; i < lights.length; ++i) {
    const { light, spec } = lights[i]!;
    store.bind(light, spec.pattern, spec.reach);
  }
}
