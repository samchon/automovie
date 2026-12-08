import type {
  IAutoMovieInspectionTrail,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

/** Use the delivery camera placed for this point, including its own clip depth. */
export function projectDrawPoint(
  camera: THREE.PerspectiveCamera,
  origin: THREE.Vector3,
): IAutoMovieInspectionTrail.IProjection {
  const clip: THREE.Vector4 = new THREE.Vector4(origin.x, origin.y, origin.z, 1)
    .applyMatrix4(camera.matrixWorldInverse)
    .applyMatrix4(camera.projectionMatrix);
  // The eye plane has no image point, and clip w is negative behind the eye.
  if (clip.w === 0) return { status: "unprojectable" };
  if (clip.w < 0) return { status: "behind" };
  const ndc: IAutoMovieVector3 = {
    x: clip.x / clip.w,
    y: clip.y / clip.w,
    z: clip.z / clip.w,
  };
  return {
    status:
      Math.abs(ndc.z) > 1
        ? "depth-clipped"
        : Math.abs(ndc.x) > 1 || Math.abs(ndc.y) > 1
          ? "outside"
          : "in-frame",
    ndc,
  };
}
