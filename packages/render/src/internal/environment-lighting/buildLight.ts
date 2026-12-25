import type { IAutoMovieLight } from "@automovie/interface";
import type * as THREE from "three";

import type { ILightPatternStore } from "../light-kinds/ILightPatternStore";
import { LIGHT_KINDS } from "../light-kinds/LIGHT_KINDS";
import { applySceneLightState } from "./applySceneLightState";

/**
 * Build the light of three.js that a declared light is drawn with.
 *
 * Its kind makes the light; every value, the placement included, is written by
 * `applySceneLightState`, the call that also moves a light over time, so a
 * placed light and an animated one cannot read a field two ways.
 *
 * A host that assembles its own scene graph lights it with this from
 * `scene.lights`: a page with lights of its own proves nothing about the film.
 */
export function buildLight(
  light: IAutoMovieLight,
  patterns?: ILightPatternStore,
): THREE.Light {
  const built: THREE.Light = LIGHT_KINDS[light.type].create();
  applySceneLightState(built, light, patterns);
  return built;
}
