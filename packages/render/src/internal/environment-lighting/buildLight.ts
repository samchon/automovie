import type { IAutoMovieLight } from "@automovie/interface";
import * as THREE from "three";

import { aimLight } from "./aimLight";
import { applyLightShadow } from "./applyLightShadow";
import { applySceneLightState } from "./applySceneLightState";
import { initRectAreaLightUniforms } from "./initRectAreaLightUniforms";

/**
 * Build the `three.js` light one staged light plays on, aimed the way the
 * artifact says. The kind decides the class; every value INCLUDING the
 * placement is written by applyLightState, the same call a shot's
 * `lightMotions` uses each frame, so placing a light and animating it cannot
 * map `range`, `coneAngle` or the transform two different ways; the two aimed
 * kinds then get their target (aimLight), which is the half of a light's
 * placement `three.js` does not read off a quaternion.
 *
 * The placement is deliberately NOT applied a second time here. It used to be,
 * back when `applyLightState` wrote everything except the transform; now that
 * one writer owns the whole light, repeating the call would be a second
 * statement of the same fact, and the kind of duplicate that survives right up
 * until the two copies disagree.
 *
 * Exported because a host that assembles its own scene graph (a production's
 * film page) must light it from `scene.lights` rather than from a hardcoded
 * source of its own: a page that lights itself proves nothing about the film's
 * lighting, which is how the aim defect in #1356 survived every capture.
 */
export function buildLight(light: IAutoMovieLight): THREE.Light {
  if (light.type === "point") {
    const built: THREE.PointLight = new THREE.PointLight();
    applySceneLightState(built, light);
    applyLightShadow(built, light);
    return built;
  }
  if (light.type === "area") {
    // A `RectAreaLight` shades through a lookup texture pair the core bundle
    // does not install, and an uninitialized one lights nothing at all. The
    // install is global renderer state, so it happens once, here, where the
    // first panel is built: a host that stages no area light pays nothing, and
    // one that stages ten cannot forget.
    initRectAreaLightUniforms();
    const built: THREE.RectAreaLight = new THREE.RectAreaLight(
      undefined,
      undefined,
      light.width,
      light.height,
    );
    applySceneLightState(built, light);
    // No `aimLight`: a `RectAreaLight` has no target object and emits from the
    // face its own local −Z points at, which is already the forward axis
    // `stageScene` rotated onto the authored direction.
    return built;
  }
  const built: THREE.DirectionalLight | THREE.SpotLight =
    light.type === "directional"
      ? new THREE.DirectionalLight()
      : new THREE.SpotLight();
  applySceneLightState(built, light);
  if (light.type === "spot") applyLightShadow(built, light);
  return aimLight(built);
}
