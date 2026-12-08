import * as THREE from "three";

import type { IFilmIndirectStage } from "./IFilmIndirectStage";
import type { IFilmIndirectTargets } from "./IFilmIndirectTargets";
import { releaseFilmIndirectTargets } from "./releaseFilmIndirectTargets";

/**
 * Size the indirect stage's occlusion targets to the raster: the current ones
 * at the same raster, or new nearest-filtered half-float targets after the old
 * ones are released, the normal target with a depth texture.
 */
export function prepareFilmIndirectTargets(
  stage: Pick<IFilmIndirectStage, "targets">,
  width: number,
  height: number,
): IFilmIndirectTargets {
  if (
    stage.targets !== null &&
    stage.targets.width === width &&
    stage.targets.height === height
  )
    return stage.targets;
  releaseFilmIndirectTargets(stage);
  function target(depth: boolean): THREE.WebGLRenderTarget {
    return new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: depth,
      ...(depth ? { depthTexture: new THREE.DepthTexture(width, height) } : {}),
    });
  }
  stage.targets = {
    width,
    height,
    normal: target(true),
    raw: target(false),
    visibility: target(false),
  };
  return stage.targets;
}
