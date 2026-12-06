import type { IAutoMovieMedium } from "@automovie/interface";
import * as THREE from "three";

import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { FILM_MEDIUM_DITHER_STEP } from "./FILM_MEDIUM_DITHER_STEP";
import type { IFilmMediumPassProps } from "./IFilmMediumPassProps";
import type { IMediumLight } from "./IMediumLight";

/**
 * The uniforms of one march draw: the linear colour and depth, the camera,
 * the medium, the sample's dither shift, the alpha matte and every light, each
 * light's shadow only when it casts one.
 *
 * The camera's world matrix must be current. The dither shift of sample
 * `index` is `index × 0.618…` modulo one, an additive recurrence that spreads
 * the accumulated samples' first steps evenly.
 */
export function buildFilmMediumUniforms(
  props: Pick<IFilmMediumPassProps, "camera" | "linear" | "index" | "alpha">,
  medium: IAutoMovieMedium,
  lights: readonly IMediumLight[],
): Record<string, THREE.IUniform> {
  const { camera, linear } = props;
  const uniforms: Record<string, THREE.IUniform> = {
    tColor: { value: linear.texture },
    tDepth: { value: linear.depthTexture },
    uProjectionInverse: { value: camera.projectionMatrixInverse.clone() },
    uCameraWorld: { value: camera.matrixWorld.clone() },
    uEye: {
      value: new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld),
    },
    uOrthographic: {
      value: isOrthographicCamera(camera) ? 1 : 0,
    },
    uScattering: { value: medium.scattering },
    uExtinction: { value: medium.scattering + medium.absorption },
    uAnisotropy: { value: medium.anisotropy },
    uShift: { value: (props.index * FILM_MEDIUM_DITHER_STEP) % 1 },
    uMatte: { value: props.alpha === "coverage" ? 1 : 0 },
  };
  lights.forEach((light: IMediumLight, i: number): void => {
    uniforms[`uColor${i}`] = { value: light.color };
    uniforms[`uPosition${i}`] = { value: light.position };
    uniforms[`uDirection${i}`] = { value: light.direction };
    uniforms[`uRange${i}`] = { value: light.range };
    uniforms[`uCone${i}`] = { value: light.cone };
    uniforms[`uAcross${i}`] = { value: light.across };
    uniforms[`uUp${i}`] = { value: light.up };
    if (light.shadow !== null) {
      uniforms[`uShadow${i}`] = { value: light.shadow.map };
      uniforms[`uBias${i}`] = { value: light.shadow.bias };
      // A cube shadow reads its depth range; a flat one, its projection.
      if (light.shadow.kind === "point")
        uniforms[`uNearFar${i}`] = {
          value: new THREE.Vector2(light.shadow.near, light.shadow.far),
        };
      else uniforms[`uShadowMatrix${i}`] = { value: light.shadow.matrix };
    }
  });
  return uniforms;
}
