import type * as THREE from "three";

import { isPointLight } from "../three-kinds/isPointLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import type { ILightPatternSpec } from "./ILightPatternSpec";
import type { IPatternedLight } from "./IPatternedLight";
import { readLightPatternSpec } from "./readLightPatternSpec";

/**
 * List every patterned point and spot light under `root`, both the lights of the
 * scene and those that models carry.
 */
export function listPatternedLights(
  root: THREE.Object3D,
): readonly IPatternedLight[] {
  const lights: IPatternedLight[] = [];
  root.traverse((object: THREE.Object3D): void => {
    if (!isPointLight(object) && !isSpotLight(object)) return;
    const spec: ILightPatternSpec | undefined = readLightPatternSpec(object);
    if (spec !== undefined) lights.push({ light: object, spec });
  });
  return lights;
}
