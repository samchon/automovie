import type { IAutoMovieLightPattern } from "@automovie/interface";
import type * as THREE from "three";

import type { ILightPatternSpec } from "./ILightPatternSpec";
import { LIGHT_PATTERN_SPEC_KEY } from "./LIGHT_PATTERN_SPEC_KEY";

/**
 * Record or clear a light's declared pattern specification on a non-enumerable
 * symbol property so scene draw passes can bind it into the scene's single
 * `ILightPatternStore` without creating per-light GPU stores or touching
 * enumerable `userData`.
 */
export function writeLightPatternSpec(
  light: THREE.PointLight | THREE.SpotLight,
  pattern: IAutoMovieLightPattern,
  reach: number,
): void {
  const host: { [LIGHT_PATTERN_SPEC_KEY]?: ILightPatternSpec } =
    light as (THREE.PointLight | THREE.SpotLight) & {
      [LIGHT_PATTERN_SPEC_KEY]?: ILightPatternSpec;
    };
  if (pattern.distribution === undefined && pattern.picture === undefined) {
    delete host[LIGHT_PATTERN_SPEC_KEY];
  } else {
    Object.defineProperty(host, LIGHT_PATTERN_SPEC_KEY, {
      value: { pattern, reach },
      configurable: true,
      writable: true,
      enumerable: false,
    });
  }
}
