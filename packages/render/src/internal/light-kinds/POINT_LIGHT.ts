import type { IAutoMoviePointLight } from "@automovie/interface";
import * as THREE from "three";

import { isPointLight } from "../three-kinds/isPointLight";
import type { IMediumShading } from "../volumetric-lighting/IMediumShading";
import { EMPTY_LIGHT_PATTERN_UNIFORMS } from "./EMPTY_LIGHT_PATTERN_UNIFORMS";
import type { ILightKind } from "./ILightKind";
import type { ILightPatternStore } from "./ILightPatternStore";
import { LIGHT_PATTERN_GLSL } from "./LIGHT_PATTERN_GLSL";
import { LIGHT_PATTERN_TEST } from "./LIGHT_PATTERN_TEST";
import { LIGHT_REACH_GLSL } from "./LIGHT_REACH_GLSL";
import { LIGHT_WINDOW_GLSL } from "./LIGHT_WINDOW_GLSL";
import { bindLightPattern } from "./bindLightPattern";
import { installLightPatterns } from "./installLightPatterns";
import { readSceneLightPatterns } from "./readSceneLightPatterns";
import { writeLightPatternSpec } from "./writeLightPatternSpec";

/** Light from one place in every direction, candela, times its pattern. */
export const POINT_LIGHT: ILightKind<IAutoMoviePointLight, THREE.PointLight> = {
  type: "point",
  is: isPointLight,
  create: (): THREE.PointLight => {
    installLightPatterns();
    return new THREE.PointLight();
  },
  write: (
    light: THREE.PointLight,
    declared: IAutoMoviePointLight,
    patterns?: ILightPatternStore,
  ): void => {
    light.distance = declared.range;
    const pattern = writeLightPatternSpec(light, declared, Math.PI);
    const store: ILightPatternStore | undefined =
      patterns ?? readSceneLightPatterns(light);
    if (store !== undefined) bindLightPattern(store, light, pattern, Math.PI);
  },
  caster: (light: THREE.PointLight): THREE.PointLight => light,
  frameShadow: (): boolean => false,
  sourceWidth: (size: number): number => size,
  // The variance filter of three.js blurs one plane, not a cube.
  filters: ["pcf", "soft"],
  faces: 6,
  medium: {
    functions: [LIGHT_PATTERN_GLSL, LIGHT_WINDOW_GLSL, LIGHT_REACH_GLSL.sphere],
    uniforms: "uniform vec3 uColor#;\nuniform vec3 uPosition#;\nuniform float uRange#;\nuniform float uDecay#;",
    shared: {
      uLightMaps: EMPTY_LIGHT_PATTERN_UNIFORMS.texture,
      uLightPlaces: EMPTY_LIGHT_PATTERN_UNIFORMS.places,
    },
    reach: "reachSphere(origin, ray, uPosition#, uRange#, near, far);",
    source: { centre: "uPosition#", spread: "0.1" },
    edged: LIGHT_PATTERN_TEST,
    statements:
      "vec3 offset = uPosition# - x; float d2 = dot(offset, offset); vec3 toward = offset * inversesqrt(max(d2, 1e-12));" +
      " vec3 e = uColor# * window(sqrt(d2), uRange#) / max(d2, 0.01) * lightPattern(uDecay#, -1.0, -toward);",
    values: (light: THREE.PointLight): Record<string, IMediumShading.Value> => ({
      uPosition: new THREE.Vector3().setFromMatrixPosition(light.matrixWorld),
      uRange: light.distance,
      uDecay: light.decay,
    }),
  },
};
