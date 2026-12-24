import type { IAutoMovieMedium } from "@automovie/interface";
import * as THREE from "three";

import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { FILM_MEDIUM_DITHER_STEP } from "./FILM_MEDIUM_DITHER_STEP";
import type { IFilmMediumPassProps } from "./IFilmMediumPassProps";
import type { IMediumLight } from "./IMediumLight";
import { MEDIUM_SHADOWS } from "./MEDIUM_SHADOWS";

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
  lights.forEach(({ values, shadow }: IMediumLight, i: number): void => {
    const bound: Record<string, unknown> = {
      ...values,
      ...(shadow === null ? {} : {
        uShadow: shadow.map,
        uBias: shadow.bias,
        ...MEDIUM_SHADOWS[shadow.kind].values(shadow),
      }),
    };
    for (const [name, value] of Object.entries(bound))
      uniforms[`${name}${i}`] = { value };
  });
  return uniforms;
}
