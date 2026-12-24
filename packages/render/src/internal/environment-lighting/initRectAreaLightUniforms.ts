import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";

/**
 * Install the `RectAreaLight` BRDF lookup tables exactly once per process.
 *
 * `UniformsLib` owns the installed tables, so its slot is the one record of
 * the install: three's `RectAreaLightUniformsLib.init` writes `LTC_FLOAT_1`
 * there and rebuilds every table on each call.
 */
export function initRectAreaLightUniforms(): void {
  if ("LTC_FLOAT_1" in THREE.UniformsLib) return;
  RectAreaLightUniformsLib.init();
}
