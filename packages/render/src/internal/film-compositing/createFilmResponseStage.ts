import * as THREE from "three";

import { createScreenPlane } from "../raster-processing/createScreenPlane";
import type { IFilmMediumPass } from "../volumetric-lighting/IFilmMediumPass";
import { createFilmMediumPass } from "../volumetric-lighting/createFilmMediumPass";
import { FILM_RESPONSE_SHADERS } from "./FILM_RESPONSE_SHADERS";
import type { IFilmResponseStage } from "./IFilmResponseStage";
import type { IFilmSampleSum } from "./IFilmSampleSum";
import { createFilmSampleSum } from "./createFilmSampleSum";

/**
 * Make the response stage's programs; no GPU resource is allocated until the
 * first draw with optics.
 *
 * Only the final program tests and writes depth, against nothing, so it
 * writes the linear frame's depth for the overlays; a disabled depth test
 * would also disable that write.
 */
export function createFilmResponseStage(): IFilmResponseStage {
  const frame: THREE.Scene = new THREE.Scene();
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(
    -1,
    1,
    1,
    -1,
    0,
    1,
  );
  const sum: IFilmSampleSum = createFilmSampleSum();
  const medium: IFilmMediumPass = createFilmMediumPass();
  const step: THREE.Vector2 = new THREE.Vector2();
  const weights: number[] = new Array<number>(32).fill(0);
  const response: THREE.Matrix3 = new THREE.Matrix3();
  const slope: THREE.Vector3 = new THREE.Vector3(1, 1, 1);
  const offset: THREE.Vector3 = new THREE.Vector3();
  const power: THREE.Vector3 = new THREE.Vector3(1, 1, 1);
  function material(
    fragment: string,
    uniforms: Record<string, THREE.IUniform>,
  ): THREE.RawShaderMaterial {
    return new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FILM_RESPONSE_SHADERS.vertex,
      fragmentShader: fragment,
      uniforms,
      // The final pass writes the linear frame's depth for the overlays; a disabled depth test would also disable that write, so it tests against nothing instead.
      depthTest: fragment === FILM_RESPONSE_SHADERS.final,
      depthFunc: THREE.AlwaysDepth,
      depthWrite: fragment === FILM_RESPONSE_SHADERS.final,
    });
  }
  const downsample: THREE.RawShaderMaterial = material(
    FILM_RESPONSE_SHADERS.downsample,
    { tSource: { value: null } },
  );
  const blur: THREE.RawShaderMaterial = material(FILM_RESPONSE_SHADERS.blur, {
    tSource: { value: null },
    uStep: { value: step },
    uWeights: { value: weights },
    uRadius: { value: 0 },
  });
  const gather: THREE.RawShaderMaterial = material(
    FILM_RESPONSE_SHADERS.gather,
    { tSource: { value: null }, uWeight: { value: 0 } },
  );
  gather.blendEquation = THREE.AddEquation;
  gather.blendSrc = THREE.OneFactor;
  gather.blendDst = THREE.OneFactor;
  const final: THREE.RawShaderMaterial = material(
    FILM_RESPONSE_SHADERS.final,
    {
      tLinear: { value: null },
      tDepth: { value: null },
      tGlare: { value: null },
      uGlareStrength: { value: 0 },
      uResponse: { value: response },
      uCurve: { value: 0 },
      // three.js's tone-mapping chunk scales by this; uResponse already carries the film's exposure.
      toneMappingExposure: { value: 1 },
      uGrade: { value: 0 },
      uSlope: { value: slope },
      uOffset: { value: offset },
      uPower: { value: power },
      uSaturation: { value: 1 },
      uAlpha: { value: 0 },
      uBlock: { value: 1 },
      uLinear: { value: 0 },
      uDither: { value: 0 },
      uLook: { value: 0 },
      uLookStops: { value: new THREE.Vector2(0, 1) },
      tCurves: { value: null },
      uCurves: { value: 0 },
      uCurvesMinimum: { value: new THREE.Vector3() },
      uCurvesMaximum: { value: new THREE.Vector3(1, 1, 1) },
      tLattice: { value: null },
      uLattice: { value: 0 },
      uLatticeMinimum: { value: new THREE.Vector3() },
      uLatticeMaximum: { value: new THREE.Vector3(1, 1, 1) },
    },
  );
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(createScreenPlane("uv"), final);
  quad.frustumCulled = false;
  frame.add(quad);
  const blank: THREE.DataTexture = new THREE.DataTexture(
    new Uint8Array(4),
    1,
    1,
  );
  blank.needsUpdate = true;
  return {
    targets: null,
    look: null,
    blank,
    quad,
    frame,
    camera,
    downsample,
    blur,
    gather,
    final,
    sum,
    medium,
    step,
    weights,
    response,
    slope,
    offset,
    power,
  };
}
