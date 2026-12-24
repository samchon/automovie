import * as THREE from "three";

import { createScreenPlane } from "../raster-processing/createScreenPlane";
import { FILM_OCCLUSION_DEFAULTS } from "./FILM_OCCLUSION_DEFAULTS";
import { FILM_OCCLUSION_SHADERS } from "./FILM_OCCLUSION_SHADERS";
import { FILM_RESPONSE_SHADERS } from "./FILM_RESPONSE_SHADERS";
import type { IFilmIndirectStage } from "./IFilmIndirectStage";

/**
 * Make the indirect stage's programs and shared uniforms; no GPU resource is
 * allocated until a draw needs one.
 */
export function createFilmIndirectStage(): IFilmIndirectStage {
  const filmResolution: THREE.Vector2 = new THREE.Vector2(1, 1);
  const probeMin: THREE.Vector3 = new THREE.Vector3();
  const probeCounts: THREE.Vector3 = new THREE.Vector3(1, 1, 1);
  const projection: THREE.Matrix4 = new THREE.Matrix4();
  const inverseProjection: THREE.Matrix4 = new THREE.Matrix4();
  const resolution: THREE.Vector2 = new THREE.Vector2();
  const blurInverseProjection: THREE.Matrix4 = new THREE.Matrix4();
  const blurResolution: THREE.Vector2 = new THREE.Vector2();
  const uniforms: Record<string, THREE.IUniform> = {
    uFilmOcclusion: { value: null },
    uFilmOcclusionOn: { value: 0 },
    uFilmResolution: { value: filmResolution },
    uFilmProbes: { value: null },
    uFilmProbesOn: { value: 0 },
    uFilmProbeMin: { value: probeMin },
    uFilmProbeSpacing: { value: 1 },
    uFilmProbeCounts: { value: probeCounts },
  };
  const normal: THREE.MeshNormalMaterial = new THREE.MeshNormalMaterial({
    side: THREE.DoubleSide,
  });
  const frame: THREE.Scene = new THREE.Scene();
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(
    -1,
    1,
    1,
    -1,
    0,
    1,
  );
  function material(
    fragment: string,
    values: Record<string, THREE.IUniform>,
  ): THREE.RawShaderMaterial {
    return new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: FILM_RESPONSE_SHADERS.vertex,
      fragmentShader: fragment,
      uniforms: values,
      depthTest: false,
      depthWrite: false,
    });
  }
  const occlusion: THREE.RawShaderMaterial = material(
    FILM_OCCLUSION_SHADERS.occlusion,
    {
      tDepth: { value: null },
      tNormal: { value: null },
      uProjection: { value: projection },
      uInverseProjection: { value: inverseProjection },
      uResolution: { value: resolution },
      uRadius: { value: 1 },
      uFalloff: { value: FILM_OCCLUSION_DEFAULTS.falloff },
      uThin: { value: FILM_OCCLUSION_DEFAULTS.thin },
      uDirections: { value: FILM_OCCLUSION_DEFAULTS.directions },
      uSteps: { value: FILM_OCCLUSION_DEFAULTS.steps },
      uSample: { value: 0 },
    },
  );
  const blur: THREE.RawShaderMaterial = material(FILM_OCCLUSION_SHADERS.blur, {
    tVisibility: { value: null },
    tDepth: { value: null },
    tNormal: { value: null },
    uProjection: { value: projection },
    uInverseProjection: { value: blurInverseProjection },
    uResolution: { value: blurResolution },
  });
  const quad: THREE.Mesh<THREE.PlaneGeometry, THREE.RawShaderMaterial> =
    new THREE.Mesh(createScreenPlane("uv"), occlusion);
  quad.frustumCulled = false;
  frame.add(quad);
  return {
    targets: null,
    probes: null,
    filmResolution,
    probeMin,
    probeCounts,
    projection,
    inverseProjection,
    resolution,
    blurInverseProjection,
    blurResolution,
    uniforms,
    normal,
    normalVariants: new Map(),
    lastNormalVariants: new Set(),
    occlusion,
    blur,
    quad,
    frame,
    camera,
  };
}
