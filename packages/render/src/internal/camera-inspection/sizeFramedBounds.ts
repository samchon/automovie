import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderViewerSubjectBounds } from "../../scene/viewer/IAutoMovieRenderViewerSubjectBounds";

/**
 * Give a box without size, such as a node that holds no geometry, a
 * neighbourhood: the cube half as wide as the delivery camera's picture is high
 * at that point. A box with a size is returned as it is.
 *
 * @returns Null for a point at the delivery camera's own eye.
 */
export function sizeFramedBounds(
  bounds: IAutoMovieRenderViewerSubjectBounds,
  camera: THREE.PerspectiveCamera,
): IAutoMovieRenderViewerSubjectBounds | null {
  const { min, max }: IAutoMovieRenderViewerSubjectBounds = bounds;
  if (min.x !== max.x || min.y !== max.y || min.z !== max.z) return bounds;
  const half: number =
    (Math.hypot(
      min.x - camera.position.x,
      min.y - camera.position.y,
      min.z - camera.position.z,
    ) *
      Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) /
    2;
  if (half === 0) return null;
  const corner = (side: number): IAutoMovieVector3 => ({
    x: min.x + side * half,
    y: min.y + side * half,
    z: min.z + side * half,
  });
  return { min: corner(-1), max: corner(1) };
}
