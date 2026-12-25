import type { IAutoMovieSpotLight } from "@automovie/interface";
import * as THREE from "three";

import { aimLight } from "../environment-lighting/aimLight";
import { isSpotLight } from "../three-kinds/isSpotLight";
import type { IMediumShading } from "../volumetric-lighting/IMediumShading";
import type { ILightKind } from "./ILightKind";
import { LIGHT_PATTERNS } from "./LIGHT_PATTERNS";
import { LIGHT_PATTERN_GLSL } from "./LIGHT_PATTERN_GLSL";
import { LIGHT_REACH_GLSL } from "./LIGHT_REACH_GLSL";
import { LIGHT_WINDOW_GLSL } from "./LIGHT_WINDOW_GLSL";
import { bindLightPattern } from "./bindLightPattern";
import { installLightPatterns } from "./installLightPatterns";
import { readLightRay } from "./readLightRay";

/**
 * Light from one place within a cone, candela, times its pattern.
 *
 * The beam is full within the inner half-angle `i` and falls to nothing at the
 * outer one `o` by `smoothstep(cos o, cos i, cos a)` of the angle `a` to its
 * axis, on surfaces and in the haze alike. three.js states `i` as the share
 * `1 - i / o` of the outer angle.
 *
 * @reference three.js r187, src/renderers/webgl/WebGLLights.js (`penumbraCos`) and getSpotAttenuation in lights_pars_begin.glsl.js; https://github.com/mrdoob/three.js
 */
export const SPOT_LIGHT: ILightKind<IAutoMovieSpotLight, THREE.SpotLight> = {
  type: "spot",
  is: isSpotLight,
  create: (): THREE.SpotLight => {
    installLightPatterns();
    return aimLight(new THREE.SpotLight());
  },
  write: (light: THREE.SpotLight, declared: IAutoMovieSpotLight): void => {
    const inner: number = Math.min(declared.innerConeAngle ?? declared.coneAngle, declared.coneAngle);
    light.distance = declared.range;
    light.angle = (declared.coneAngle * Math.PI) / 180;
    light.penumbra = 1 - inner / declared.coneAngle;
    bindLightPattern(light, declared, light.angle);
  },
  caster: (light: THREE.SpotLight): THREE.SpotLight => light,
  frameShadow: (): boolean => false,
  sourceWidth: (size: number): number => size,
  filters: ["pcf", "vsm", "soft"],
  faces: 1,
  medium: {
    functions: [LIGHT_PATTERN_GLSL, LIGHT_WINDOW_GLSL, LIGHT_REACH_GLSL.sphere, LIGHT_REACH_GLSL.cone],
    uniforms: [
      "uniform vec3 uColor#;", "uniform vec3 uPosition#;", "uniform vec3 uDirection#;",
      "uniform float uRange#;", "uniform float uCone#;", "uniform float uInnerCone#;",
      "uniform float uDecay#;",
    ].join("\n"),
    shared: {
      uLightMaps: LIGHT_PATTERNS.texture,
      uLightPlaces: LIGHT_PATTERNS.places,
    },
    reach:
      "reachSphere(origin, ray, uPosition#, uRange#, near, far);" +
      " reachCone(origin, ray, uPosition#, uDirection#, uCone#, near, far);",
    source: { centre: "uPosition#", spread: "0.1" },
    statements:
      "vec3 offset = uPosition# - x; float d2 = dot(offset, offset); vec3 toward = offset * inversesqrt(max(d2, 1e-12));" +
      " float axial = dot(-toward, uDirection#);" +
      " vec3 e = uColor# * window(sqrt(d2), uRange#) / max(d2, 0.01)" +
      " * (uInnerCone# > uCone# ? smoothstep(uCone#, uInnerCone#, axial) : step(uCone#, axial))" +
      " * lightPattern(uDecay#, acos(uCone#), -toward);",
    values: (light: THREE.SpotLight): Record<string, IMediumShading.Value> => {
      const { position, direction } = readLightRay(light);
      return {
        uPosition: position,
        uDirection: direction,
        uRange: light.distance,
        uDecay: light.decay,
        uCone: Math.cos(light.angle),
        uInnerCone: Math.cos(light.angle * (1 - light.penumbra)),
      };
    },
  },
};
