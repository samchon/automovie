import type { IAutoMovieMedium } from "@automovie/interface";
import * as THREE from "three";

import type { ILightPatternStore } from "../light-kinds/ILightPatternStore";
import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { FILM_MEDIUM_DITHER_STEP } from "./FILM_MEDIUM_DITHER_STEP";
import type { IFilmMediumPassProps } from "./IFilmMediumPassProps";
import type { IMediumLight } from "./IMediumLight";
import { MEDIUM_SHADOWS } from "./MEDIUM_SHADOWS";

const PLACE_CENTER: THREE.Vector3 = new THREE.Vector3();
const PLACE_ROTATION: THREE.Quaternion = new THREE.Quaternion();
const PLACE_RADII: THREE.Vector3 = new THREE.Vector3();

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
 *
 * When `into` is supplied (an already-compiled program's uniform record for the
 * same media count and light signature), updates its matrices, vectors and
 * arrays in place without allocating per-sample clones.
 */
export function buildFilmMediumUniforms(
  props: Pick<IFilmMediumPassProps, "camera" | "linear" | "index" | "count" | "alpha">,
  media: readonly IAutoMovieMedium[],
  lights: readonly IMediumLight[],
  patterns?: ILightPatternStore,
  into?: Record<string, THREE.IUniform>,
): Record<string, THREE.IUniform> {
  const { camera, linear } = props;
  const shift: number = (props.index * FILM_MEDIUM_DITHER_STEP) % 1;
  const steps: number = Math.min(
    64,
    Math.max(8, Math.ceil(256 / (props.count ?? 1))),
  );
  const matte: number = props.alpha === "coverage" ? 1 : 0;
  const orthographic: number = isOrthographicCamera(camera) ? 1 : 0;

  let uniforms: Record<string, THREE.IUniform>;
  if (into !== undefined) {
    uniforms = into;
    uniforms.tColor!.value = linear.texture;
    uniforms.tDepth!.value = linear.depthTexture;
    (uniforms.uProjectionInverse!.value as THREE.Matrix4).copy(
      camera.projectionMatrixInverse,
    );
    (uniforms.uCameraWorld!.value as THREE.Matrix4).copy(camera.matrixWorld);
    (uniforms.uEye!.value as THREE.Vector3).setFromMatrixPosition(
      camera.matrixWorld,
    );
    uniforms.uOrthographic!.value = orthographic;
    const scattering: number[] = uniforms.uScattering!.value as number[];
    const extinction: number[] = uniforms.uExtinction!.value as number[];
    const anisotropy: number[] = uniforms.uAnisotropy!.value as number[];
    const placed: number[] = uniforms.uPlaced!.value as number[];
    const toPlaceList: THREE.Matrix4[] = uniforms.uToPlace!.value as THREE.Matrix4[];
    for (let i: number = 0; i < media.length; ++i) {
      const item: IAutoMovieMedium = media[i]!;
      scattering[i] = item.scattering;
      extinction[i] = item.scattering + item.absorption;
      anisotropy[i] = item.anisotropy;
      placed[i] = item.within ? 1 : item.layer ? 2 : 0;
      toPlace(item, toPlaceList[i]!);
    }
    uniforms.uShift!.value = shift;
    uniforms.uSteps!.value = steps;
    uniforms.uMatte!.value = matte;
  } else {
    const scattering: number[] = new Array<number>(media.length);
    const extinction: number[] = new Array<number>(media.length);
    const anisotropy: number[] = new Array<number>(media.length);
    const placed: number[] = new Array<number>(media.length);
    const toPlaceList: THREE.Matrix4[] = new Array<THREE.Matrix4>(media.length);
    for (let i: number = 0; i < media.length; ++i) {
      const item: IAutoMovieMedium = media[i]!;
      scattering[i] = item.scattering;
      extinction[i] = item.scattering + item.absorption;
      anisotropy[i] = item.anisotropy;
      placed[i] = item.within ? 1 : item.layer ? 2 : 0;
      toPlaceList[i] = toPlace(item, new THREE.Matrix4());
    }
    uniforms = {
      tColor: { value: linear.texture },
      tDepth: { value: linear.depthTexture },
      uProjectionInverse: { value: camera.projectionMatrixInverse.clone() },
      uCameraWorld: { value: camera.matrixWorld.clone() },
      uEye: {
        value: new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld),
      },
      uOrthographic: { value: orthographic },
      uScattering: { value: scattering },
      uExtinction: { value: extinction },
      uAnisotropy: { value: anisotropy },
      uPlaced: { value: placed },
      uToPlace: { value: toPlaceList },
      uShift: { value: shift },
      uSteps: { value: steps },
      uMatte: { value: matte },
    };
  }

  for (let i: number = 0; i < lights.length; ++i) {
    const { kind, values, shadow }: IMediumLight = lights[i]!;
    if (kind.medium.shared !== undefined) {
      for (const [name, value] of Object.entries(kind.medium.shared))
        writeUniform(uniforms, name, value);
    }
    if (patterns !== undefined && "uLightMaps" in uniforms) {
      writeUniform(uniforms, "uLightMaps", patterns.texture);
      writeUniform(uniforms, "uLightPlaces", patterns.places);
    }
    for (const [name, value] of Object.entries(values))
      writeUniform(uniforms, `${name}${i}`, value);
    if (shadow !== null) {
      writeUniform(uniforms, `uShadow${i}`, shadow.map);
      writeUniform(uniforms, `uBias${i}`, shadow.bias);
      for (const [name, value] of Object.entries(
        MEDIUM_SHADOWS[shadow.kind].values(shadow),
      ))
        writeUniform(uniforms, `${name}${i}`, value);
    }
  }
  return uniforms;
}

function writeUniform(
  uniforms: Record<string, THREE.IUniform>,
  name: string,
  value: unknown,
): void {
  const existing: THREE.IUniform | undefined = uniforms[name];
  if (existing !== undefined) existing.value = value;
  else uniforms[name] = { value };
}

/** From the scene to the frame where an ellipsoid is the unit sphere, or layer parameters for height layers. */
function toPlace({ within, layer }: IAutoMovieMedium, matrix: THREE.Matrix4): THREE.Matrix4 {
  if (layer !== undefined) {
    matrix.identity();
    matrix.elements[0] = layer.baseHeight;
    matrix.elements[5] = layer.scaleHeight;
    return matrix;
  }
  if (within === undefined) return matrix.identity();
  return matrix
    .compose(
      PLACE_CENTER.copy(within.center),
      PLACE_ROTATION.copy(within.rotation),
      PLACE_RADII.copy(within.radii),
    )
    .invert();
}
