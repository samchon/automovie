import * as THREE from "three";

import { EMPTY_LIGHT_PATTERN_UNIFORMS } from "./EMPTY_LIGHT_PATTERN_UNIFORMS";
import type { ILightPatternStore } from "./ILightPatternStore";
import { LIGHT_PATTERN_RETIRED_KEY } from "./LIGHT_PATTERN_RETIRED_KEY";
import { LIGHT_PATTERN_SLOTS } from "./LIGHT_PATTERN_SLOTS";
import { installLightPatterns } from "./installLightPatterns";

/**
 * Activate an owned `ILightPatternStore` in Three.js's shared `ShaderLib`
 * uniform handles for the duration of `run()`, restoring the prior bindings
 * in `finally` (or `EMPTY_LIGHT_PATTERN_UNIFORMS` if the saved store was
 * disposed while this scope was active). No-op when `store` is `undefined`.
 */
export function withLightPatternStore<Result>(
  store: ILightPatternStore | undefined,
  run: () => Result,
): Result {
  if (store === undefined || store.activeCount === 0) return run();
  installLightPatterns();
  const uniforms: Record<string, THREE.IUniform> = THREE.ShaderLib.physical.uniforms;
  const maps = uniforms.automovieLightMaps?.value as
    | { 0: THREE.DataArrayTexture; length: number }
    | undefined;
  const places = uniforms.automovieLightPlaces?.value as
    | ({ [index: number]: THREE.Matrix4; length: number })
    | undefined;
  if (maps === undefined || places === undefined) return run();
  const priorTexture: THREE.DataArrayTexture = maps[0];
  const priorPlaces: THREE.Matrix4[] = new Array(LIGHT_PATTERN_SLOTS);
  for (let i: number = 0; i < LIGHT_PATTERN_SLOTS; ++i) {
    const existing: THREE.Matrix4 | undefined = places[i];
    priorPlaces[i] =
      existing !== undefined
        ? existing
        : EMPTY_LIGHT_PATTERN_UNIFORMS.places[i]!;
    places[i] = store.places[i]!;
  }
  maps[0] = store.texture;
  try {
    return run();
  } finally {
    const priorRetired: boolean =
      (priorTexture as THREE.DataArrayTexture & {
        [LIGHT_PATTERN_RETIRED_KEY]?: boolean;
      })[LIGHT_PATTERN_RETIRED_KEY] === true;
    if (priorRetired) {
      maps[0] = EMPTY_LIGHT_PATTERN_UNIFORMS.texture;
      for (let i: number = 0; i < LIGHT_PATTERN_SLOTS; ++i)
        places[i] = EMPTY_LIGHT_PATTERN_UNIFORMS.places[i]!;
    } else {
      maps[0] = priorTexture;
      for (let i: number = 0; i < LIGHT_PATTERN_SLOTS; ++i)
        places[i] = priorPlaces[i]!;
    }
  }
}
