import { AutoMovieGeometryMath } from "@automovie/geometry";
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
    x: AutoMovieGeometryMath.sin(azimuth) * AutoMovieGeometryMath.cos(elevation),
    y: AutoMovieGeometryMath.sin(elevation),
    z: AutoMovieGeometryMath.cos(azimuth) * AutoMovieGeometryMath.cos(elevation),
  };
}
