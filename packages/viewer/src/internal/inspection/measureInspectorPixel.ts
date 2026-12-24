import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

/**
 * Metres that one pixel of a picture spans at a world point, across the view.
 *
 * The point is projected, moved by one row of pixels and projected back at the
 * same depth, so the camera's own projection answers whatever its lens is.
 *
 * @param camera The camera the picture is drawn through.
 * @param point The world point.
 * @param height The picture's height in pixels.
 */
export function measureInspectorPixel(
  camera: THREE.Camera,
  point: IAutoMovieVector3,
  height: number,
): number {
  const project: THREE.Matrix4 = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorld.clone().invert(),
  );
  const from: THREE.Vector3 = new THREE.Vector3(point.x, point.y, point.z);
  const to: THREE.Vector3 = from.clone().applyMatrix4(project);
  // Normalized device coordinates are two units high.
  to.y += 2 / height;
  to.applyMatrix4(project.invert());
  return from.distanceTo(to);
}
