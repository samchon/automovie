import type { IAutoMovieShotLightingInput } from "@automovie/interface";
import * as THREE from "three";

import { applySceneLightState } from "../environment-lighting/applySceneLightState";

/** Apply each admitted light by id, preserving partial results and diagnostics. */
export function applySceneLightMotion(
  resolved: IAutoMovieShotLightingInput.IResult,
  resolve: (light: string) => THREE.Light | undefined,
): IAutoMovieShotLightingInput.IResult {
  for (const light of resolved.value) {
    const target: THREE.Light | undefined = resolve(light.id);
    if (target === undefined) continue;
    applySceneLightState(target, light);
  }
  return resolved;
}
