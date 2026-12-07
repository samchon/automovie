import * as THREE from "three";

import type { IFilmMediumPass } from "./IFilmMediumPass";

/**
 * The march target at a raster: the kept one when its size matches, otherwise
 * a new nearest-filtered half-float RGBA target without depth, the old one
 * disposed.
 */
export function prepareFilmMediumTarget(
  pass: Pick<IFilmMediumPass, "target">,
  width: number,
  height: number,
): THREE.WebGLRenderTarget {
  if (
    pass.target !== null &&
    pass.target.width === width &&
    pass.target.height === height
  )
    return pass.target;
  pass.target?.dispose();
  pass.target = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    generateMipmaps: false,
    depthBuffer: false,
  });
  return pass.target;
}
