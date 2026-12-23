import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";

/** The unit direction from a viewpoint's subject to its eye. */
export function viewpointDirection(
  viewpoint: IAutoMovieRenderViewerViewpoint,
): IAutoMovieVector3 {
  const azimuth: number = THREE.MathUtils.degToRad(viewpoint.azimuthDeg);
  const elevation: number = THREE.MathUtils.degToRad(viewpoint.elevationDeg);
  return {
    x: Math.sin(azimuth) * Math.cos(elevation),
    y: Math.sin(elevation),
    z: Math.cos(azimuth) * Math.cos(elevation),
  };
}
