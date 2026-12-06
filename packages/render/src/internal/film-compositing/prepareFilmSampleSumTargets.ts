import * as THREE from "three";

import type { IFilmSampleSum } from "./IFilmSampleSum";
import { releaseFilmSampleSumTargets } from "./releaseFilmSampleSumTargets";

/**
 * The two sum targets at a raster: the kept pair when its size matches,
 * otherwise two new nearest-filtered, edge-clamped 32-bit float RGBA targets
 * without depth, the old pair released.
 */
export function prepareFilmSampleSumTargets(
  sum: Pick<IFilmSampleSum, "sums">,
  width: number,
  height: number,
): [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget] {
  if (
    sum.sums !== null &&
    sum.sums[0].width === width &&
    sum.sums[0].height === height
  )
    return sum.sums;
  releaseFilmSampleSumTargets(sum);
  const target = (): THREE.WebGLRenderTarget =>
    new THREE.WebGLRenderTarget(width, height, {
      type: THREE.FloatType,
      format: THREE.RGBAFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      generateMipmaps: false,
      depthBuffer: false,
    });
  sum.sums = [target(), target()];
  return sum.sums;
}
