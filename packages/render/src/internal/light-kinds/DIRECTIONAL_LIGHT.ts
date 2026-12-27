import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieDirectionalLight,
  IAutoMovieLight,
} from "@automovie/interface";
import * as THREE from "three";

import { aimLight } from "../environment-lighting/aimLight";
import { anchorDirectionalShadow } from "../environment-lighting/anchorDirectionalShadow";
import { isDirectionalLight } from "../three-kinds/isDirectionalLight";
import type { IMediumShading } from "../volumetric-lighting/IMediumShading";
import type { ILightKind } from "./ILightKind";
import { readLightRay } from "./readLightRay";

/** Parallel light from one direction, lux. */
export const DIRECTIONAL_LIGHT: ILightKind<IAutoMovieDirectionalLight, THREE.DirectionalLight> = {
  type: "directional",
  is: isDirectionalLight,
  create: (): THREE.DirectionalLight => aimLight(new THREE.DirectionalLight()),
  write: (): void => {},
  caster: (light: THREE.DirectionalLight): THREE.DirectionalLight => light,
  frameShadow: (
    light: THREE.DirectionalLight,
    declared: IAutoMovieLight["shadow"],
  ): boolean =>
    anchorDirectionalShadow(light, declared?.directional),
  sourceWidth: (size: number): number => 2 * AutoMovieGeometryMath.tan((size * Math.PI) / 360),
  filters: ["pcf", "vsm", "soft"],
  faces: 1,
  medium: {
    functions: [],
    uniforms: "uniform vec3 uColor#;\nuniform vec3 uDirection#;",
    reach: "",
    source: null,
    statements: "vec3 toward = -uDirection#; vec3 e = uColor#;",
    values: (
      light: THREE.DirectionalLight,
    ): Record<string, IMediumShading.Value> => ({
      uDirection: readLightRay(light).direction,
    }),
  },
};
