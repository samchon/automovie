import type * as THREE from "three";

import type { ILightPatternSpec } from "./ILightPatternSpec";
import { LIGHT_PATTERN_SPEC_KEY } from "./LIGHT_PATTERN_SPEC_KEY";

/**
 * Read a light's JSON-cloneable pattern declaration from `userData`, if any.
 */
export function readLightPatternSpec(
  light: THREE.PointLight | THREE.SpotLight,
): ILightPatternSpec | undefined {
  const spec: unknown = light.userData[LIGHT_PATTERN_SPEC_KEY];
  return spec !== null && typeof spec === "object"
    ? (spec as ILightPatternSpec)
    : undefined;
}
