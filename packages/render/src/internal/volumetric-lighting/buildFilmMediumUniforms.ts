import type { IAutoMovieMedium } from "@automovie/interface";
import * as THREE from "three";

import type { ILightPatternStore } from "../light-kinds/ILightPatternStore";
import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { FILM_MEDIUM_DITHER_STEP } from "./FILM_MEDIUM_DITHER_STEP";
import type { IFilmMediumPassProps } from "./IFilmMediumPassProps";
import type { IMediumLight } from "./IMediumLight";
import { MEDIUM_SHADOWS } from "./MEDIUM_SHADOWS";

/**
 * The uniforms of one march draw: the linear colour and depth, the camera,
 * the media, the sample's dither shift, the alpha matte and every light, each
 * light's shadow only when it casts one.
 *
 * The camera's world matrix must be current. The dither shift of sample
 * `index` is `index × 0.618…` modulo one, an additive recurrence that spreads
 * the accumulated samples' first steps evenly.
 *
 * A shadowed light takes 64 steps in a picture of one, and the samples of a picture
 * share 256, so that the edge of a shadow lies in their mean within two steps of an
 * 8 bit colour, and within 0.6 in the root mean square.
 */
export function buildFilmMediumUniforms(
  props: Pick<IFilmMediumPassProps, "camera" | "linear" | "index" | "count" | "alpha">,
  media: readonly IAutoMovieMedium[],
  lights: readonly IMediumLight[],
  patterns?: ILightPatternStore,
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
    uScattering: { value: media.map((item): number => item.scattering) },
    uExtinction: {
      value: media.map((item): number => item.scattering + item.absorption),
    },
    uAnisotropy: { value: media.map((item): number => item.anisotropy) },
    uPlaced: { value: media.map((item): number => item.within ? 1 : 0) },
    uToPlace: { value: media.map(toPlace) },
    uShift: { value: (props.index * FILM_MEDIUM_DITHER_STEP) % 1 },
    uSteps: {
      value: Math.min(64, Math.max(8, Math.ceil(256 / (props.count ?? 1)))),
    },
    uMatte: { value: props.alpha === "coverage" ? 1 : 0 },
  };
  lights.forEach(({ kind, values, shadow }: IMediumLight, i: number): void => {
    for (const [name, value] of Object.entries(kind.medium.shared ?? {}))
      uniforms[name] = { value };
    if (patterns !== undefined && "uLightMaps" in uniforms) {
      uniforms.uLightMaps = { value: patterns.texture };
      uniforms.uLightPlaces = { value: patterns.places };
    }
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

/** From the scene to the frame where the place of a medium is the unit sphere. */
function toPlace({ within }: IAutoMovieMedium): THREE.Matrix4 {
  const matrix: THREE.Matrix4 = new THREE.Matrix4();
  if (within === undefined) return matrix;
  return matrix.compose(
    new THREE.Vector3().copy(within.center),
    new THREE.Quaternion().copy(within.rotation),
    new THREE.Vector3().copy(within.radii),
  ).invert();
}
