import type { IAutoMovieAreaLight } from "@automovie/interface";
import * as THREE from "three";

import { PANEL_CASTERS } from "../environment-lighting/PANEL_CASTERS";
import { addPanelCaster } from "../environment-lighting/addPanelCaster";
import { initRectAreaLightUniforms } from "../environment-lighting/initRectAreaLightUniforms";
import { installPanelShadows } from "../environment-lighting/installPanelShadows";
import { isRectAreaLight } from "../three-kinds/isRectAreaLight";
import type { IMediumShading } from "../volumetric-lighting/IMediumShading";
import type { ILightKind } from "./ILightKind";
import { LIGHT_PANEL_GLSL } from "./LIGHT_PANEL_GLSL";

/**
 * Light from a rectangle toward its own -Z, cd/m². The renderer reads the
 * rectangle's half extents along its world axes and ignores its scale, and so
 * does the haze.
 */
export const AREA_LIGHT: ILightKind<IAutoMovieAreaLight, THREE.RectAreaLight> = {
  type: "area",
  is: isRectAreaLight,
  create: (): THREE.RectAreaLight => {
    // Without its lookup tables a panel lights nothing, and the core bundle of
    // three.js does not install them.
    initRectAreaLightUniforms();
    installPanelShadows();
    return new THREE.RectAreaLight();
  },
  write: (light: THREE.RectAreaLight, declared: IAutoMovieAreaLight): void => {
    light.width = declared.width;
    light.height = declared.height;
  },
  caster: (
    light: THREE.RectAreaLight,
    needed?: boolean,
  ): THREE.PointLight | null =>
    PANEL_CASTERS.get(light) ?? (needed === true ? addPanelCaster(light) : null),
  frameShadow: (): boolean => false,
  // A disc of the panel's area, for a frame of one sample.
  sourceWidth: (_: number, { width, height }: THREE.RectAreaLight): number =>
    2 * Math.sqrt((width * height) / Math.PI),
  filters: ["pcf", "soft"],
  faces: 6,
  medium: {
    functions: [LIGHT_PANEL_GLSL],
    uniforms: [
      "uniform vec3 uColor#;", "uniform vec3 uPosition#;", "uniform vec3 uDirection#;",
      "uniform vec3 uAcross#;", "uniform vec3 uUp#;",
    ].join("\n"),
    // Only the air before the panel is lit.
    reach:
      "float before = dot(origin - uPosition#, uDirection#); float toFront = dot(ray, uDirection#);" +
      " if (toFront > 0.0) near = max(near, -before / toFront);" +
      " else if (toFront < 0.0) far = min(far, -before / toFront);" +
      " else if (before <= 0.0) far = near;",
    source: { centre: "uPosition#", spread: "length(uAcross# + uUp#)" },
    statements:
      "vec3 toward = normalize(uPosition# - x); vec3 e = uColor# * panel(x, uPosition#, uAcross#, uUp#, uDirection#);",
    values: (
      light: THREE.RectAreaLight,
    ): Record<string, IMediumShading.Value> => {
      const rotation: THREE.Matrix4 = new THREE.Matrix4().extractRotation(light.matrixWorld);
      return {
        uPosition: new THREE.Vector3().setFromMatrixPosition(light.matrixWorld),
        uDirection: new THREE.Vector3(0, 0, -1).applyMatrix4(rotation),
        uAcross: new THREE.Vector3(light.width / 2, 0, 0).applyMatrix4(rotation),
        uUp: new THREE.Vector3(0, light.height / 2, 0).applyMatrix4(rotation),
      };
    },
  },
};
