import type * as THREE from "three";

import type { ILightPatternOwner } from "./ILightPatternOwner";
import { LIGHT_PATTERN_OWNER_KEY } from "./LIGHT_PATTERN_OWNER_KEY";

/**
 * Read the active runtime ownership handle attached non-enumerably to a bound
 * point or spot light, or `undefined` when the light is unbound.
 */
export function readLightPatternOwner(
  light: THREE.PointLight | THREE.SpotLight,
): ILightPatternOwner | undefined {
  return (
    light as (THREE.PointLight | THREE.SpotLight) & {
      [LIGHT_PATTERN_OWNER_KEY]?: ILightPatternOwner;
    }
  )[LIGHT_PATTERN_OWNER_KEY];
}
