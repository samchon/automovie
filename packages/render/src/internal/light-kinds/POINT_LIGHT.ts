import type { IAutoMoviePointLight } from "@automovie/interface";
import * as THREE from "three";

import { isPointLight } from "../three-kinds/isPointLight";
import type { IMediumShading } from "../volumetric-lighting/IMediumShading";
import type { ILightKind } from "./ILightKind";
import { LIGHT_REACH_GLSL } from "./LIGHT_REACH_GLSL";
import { LIGHT_WINDOW_GLSL } from "./LIGHT_WINDOW_GLSL";

/** Light from one place in every direction, candela. */
export const POINT_LIGHT: ILightKind<IAutoMoviePointLight, THREE.PointLight> = {
  type: "point",
  is: isPointLight,
  create: (): THREE.PointLight => new THREE.PointLight(),
  write: (light: THREE.PointLight, declared: IAutoMoviePointLight): void => {
    light.distance = declared.range;
  },
  shadow: (light: THREE.PointLight): THREE.PointLightShadow => light.shadow,
  frameShadow: (): boolean => false,
  sourceWidth: (size: number): number => size,
  // The variance filter of three.js blurs one plane, not a cube.
  filters: ["pcf", "soft"],
  faces: 6,
  areaTables: false,
  medium: {
    functions: [LIGHT_WINDOW_GLSL, LIGHT_REACH_GLSL.sphere],
    uniforms: "uniform vec3 uColor#;\nuniform vec3 uPosition#;\nuniform float uRange#;",
    reach: "reachSphere(origin, ray, uPosition#, uRange#, near, far);",
    source: { centre: "uPosition#", spread: "0.1" },
    statements:
      "vec3 offset = uPosition# - x; float d2 = dot(offset, offset); vec3 toward = offset * inversesqrt(max(d2, 1e-12));" +
      " vec3 e = uColor# * window(sqrt(d2), uRange#) / max(d2, 0.01);",
    values: (light: THREE.PointLight): Record<string, IMediumShading.Value> => ({
      uPosition: new THREE.Vector3().setFromMatrixPosition(light.matrixWorld),
      uRange: light.distance,
    }),
  },
};
