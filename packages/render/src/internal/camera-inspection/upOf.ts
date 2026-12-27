import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import { viewpointDirection } from "./viewpointDirection";

/**
 * The picture-up of a viewpoint before the camera is levelled against its line
 * of sight: `-Z` from the top, `+Z` from the bottom, `+Y` otherwise, turned by
 * the viewpoint's roll about the line of sight.
 */
export function upOf(
  viewpoint: IAutoMovieRenderViewerViewpoint,
): IAutoMovieVector3 {
  const azimuth: number = THREE.MathUtils.degToRad(viewpoint.azimuthDeg);
  const sign: number = Math.sign(viewpoint.elevationDeg);
  const level: IAutoMovieVector3 =
    Math.abs(viewpoint.elevationDeg) !== 90
      ? { x: 0, y: 1, z: 0 }
      : {
          x: -sign * AutoMovieGeometryMath.sin(azimuth),
          y: 0,
          z: -sign * AutoMovieGeometryMath.cos(azimuth),
        };
  if ((viewpoint.rollDeg ?? 0) === 0) return level;
  const back: IAutoMovieVector3 = viewpointDirection(viewpoint);
  const { x, y, z }: THREE.Vector3 = new THREE.Vector3(
    level.x,
    level.y,
    level.z,
  ).applyAxisAngle(
    new THREE.Vector3(back.x, back.y, back.z),
    THREE.MathUtils.degToRad(viewpoint.rollDeg!),
  );
  return { x, y, z };
}
