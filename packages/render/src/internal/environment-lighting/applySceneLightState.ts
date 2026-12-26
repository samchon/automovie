import type { IAutoMovieLight } from "@automovie/interface";
import type * as THREE from "three";

import type { ILightKind } from "../light-kinds/ILightKind";
import type { ILightPatternStore } from "../light-kinds/ILightPatternStore";
import { LIGHT_KINDS } from "../light-kinds/LIGHT_KINDS";
import { applySceneObjectTransform } from "../skeletal-pose/applySceneObjectTransform";
import { applyLightShadow } from "./applyLightShadow";

/**
 * Write a declared light's values onto the light of three.js it is drawn with:
 * placement, colour, intensity, shadow and what its kind has of its own.
 *
 * This is the one place where a declaration meets three.js. `buildLight` calls
 * it to place a light and `applySceneLightMotion` to move it, always with
 * absolute values, so the lighting is a function of scene, clips and time: a
 * light that nothing moves returns to its staged state. A light of another kind
 * than the declaration takes only the fields every light has.
 */
export function applySceneLightState(
  target: THREE.Light,
  light: IAutoMovieLight,
  patterns?: ILightPatternStore,
): void {
  const kind: ILightKind = LIGHT_KINDS[light.type];
  applySceneObjectTransform(target, light.transform);
  target.color.setRGB(light.color.r, light.color.g, light.color.b);
  target.intensity = light.intensity;
  if (!kind.is(target)) return;
  kind.write(target, light, patterns);
  applyLightShadow(target, light);
}
