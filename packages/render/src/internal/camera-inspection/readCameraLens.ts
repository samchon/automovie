import { AutoMovieGeometryMath } from "@automovie/geometry";
import * as THREE from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { isOrthographicCamera } from "../three-kinds/isOrthographicCamera";
import { isPerspectiveCamera } from "../three-kinds/isPerspectiveCamera";

/**
 * Read what any camera's lens is: its kind, the picture's angle or height and
 * its clip depths.
 *
 * A perspective or orthographic camera states these itself. Any other camera
 * is read by its projection matrix. Its fourth row tells the kind, since only a
 * perspective one divides by depth. With `a` and `b` the third and fourth
 * number of its third row, a depth `d` lands at `(b - a d) / d` for a
 * perspective and `b - a d` for a parallel projection, so the clip depths are
 * the `d` that land at the ends of the depth range.
 */
export function readCameraLens(
  camera: THREE.Camera,
): AutoMovieRenderInspectionCamera.ILens {
  if (isPerspectiveCamera(camera))
    return {
      type: "perspective",
      fovDeg: camera.fov,
      near: camera.near,
      far: camera.far,
    };
  if (isOrthographicCamera(camera))
    return {
      type: "orthographic",
      height: camera.top - camera.bottom,
      near: camera.near,
      far: camera.far,
    };
  const matrix: number[] = camera.projectionMatrix.elements;
  const perspective: boolean = matrix[11] !== 0;
  // A projection means the same times any number, so it is read per unit of
  // depth or of the parallel picture.
  const unit: number = perspective ? -matrix[11]! : matrix[15]!;
  const a: number = matrix[10]! / unit;
  const b: number = matrix[14]! / unit;
  function depthAt(end: number): number {
    const depth: number = perspective ? b / (end + a) : (b - end) / a;
    // A projection without a far plane reaches it at infinity of either sign.
    return Math.abs(depth) === Infinity ? Infinity : depth;
  }
  const [first, last]: readonly [number, number] = camera.reversedDepth
    ? [1, 0]
    : [camera.coordinateSystem === THREE.WebGPUCoordinateSystem ? 0 : -1, 1];
  const clips: { near: number; far: number } = {
    near: depthAt(first),
    far: depthAt(last),
  };
  const half: number = Math.abs(unit / matrix[5]!);
  return perspective
    ? {
        type: "perspective",
        fovDeg: THREE.MathUtils.radToDeg(
          2 * AutoMovieGeometryMath.atan2(half, 1),
        ),
        ...clips,
      }
    : { type: "orthographic", height: 2 * half, ...clips };
}
