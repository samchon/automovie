import type { IAutoMoviePointLight } from "@automovie/interface";
import * as THREE from "three";

import { isPointLight } from "../three-kinds/isPointLight";
import type { IMediumShading } from "../volumetric-lighting/IMediumShading";
import type { ILightKind } from "./ILightKind";
import { LIGHT_PATTERNS } from "./LIGHT_PATTERNS";
import { LIGHT_PATTERN_GLSL } from "./LIGHT_PATTERN_GLSL";
import { LIGHT_REACH_GLSL } from "./LIGHT_REACH_GLSL";
import { LIGHT_WINDOW_GLSL } from "./LIGHT_WINDOW_GLSL";
import { bindLightPattern } from "./bindLightPattern";
import { installLightPatterns } from "./installLightPatterns";

/** Light from one place in every direction, candela, times its pattern. */
export const POINT_LIGHT: ILightKind<IAutoMoviePointLight, THREE.PointLight> = {
  type: "point",
  is: isPointLight,
  create: (): THREE.PointLight => {
    installLightPatterns();
    return new THREE.PointLight();
  },
  write: (light: THREE.PointLight, declared: IAutoMoviePointLight): void => {
    light.distance = declared.range;
    bindLightPattern(light, declared, Math.PI);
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
      uLightMaps: LIGHT_PATTERNS.texture,
      uLightPlaces: LIGHT_PATTERNS.places,
    },
    reach: "reachSphere(origin, ray, uPosition#, uRange#, near, far);",
    source: { centre: "uPosition#", spread: "0.1" },
    statements:
      "vec3 offset = uPosition# - x; float d2 = dot(offset, offset); vec3 toward = offset * inversesqrt(max(d2, 1e-12));" +
      " vec3 e = uColor# * window(sqrt(d2), uRange#) / max(d2, 0.01) * lightPattern(uDecay#, PI, -toward);",
    values: (light: THREE.PointLight): Record<string, IMediumShading.Value> => ({
      uPosition: new THREE.Vector3().setFromMatrixPosition(light.matrixWorld),
      uRange: light.distance,
      uDecay: light.decay,
    }),
  },
};
