import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";

/**
 * The picture-up a viewpoint documents: `-Z` from the top, `+Z` from the
 * bottom, `+Y` otherwise.
 */
export function upOf(
  viewpoint: IAutoMovieRenderViewerViewpoint,
): IAutoMovieVector3 {
  if (Math.abs(viewpoint.elevationDeg) !== 90) return { x: 0, y: 1, z: 0 };
  const sign: number = Math.sign(viewpoint.elevationDeg);
  const azimuth: number = THREE.MathUtils.degToRad(viewpoint.azimuthDeg);
  return { x: -sign * Math.sin(azimuth), y: 0, z: -sign * Math.cos(azimuth) };
}
