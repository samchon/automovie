import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderViewerSubjectPose } from "../../scene/skeletal/IAutoMovieRenderViewerSubjectPose";

/**
 * Apply an admitted inspection pose to a borrowed perspective camera and
 * update its projection and world matrix. World position is written as local
 * position, requiring an unparented camera or identity parent transform;
 * failure does not roll back earlier mutations.
 */
export function applyViewerSubjectPose(
  camera: THREE.PerspectiveCamera,
  pose: IAutoMovieRenderViewerSubjectPose,
): void {
  camera.position.set(pose.position.x, pose.position.y, pose.position.z);
  camera.fov = pose.lens.fovDeg;
  camera.aspect = pose.lens.aspect;
  camera.near = pose.near;
  camera.far = pose.far;
  const { x, y, z }: IAutoMovieVector3 = pose.up ?? levelUp(pose);
  camera.up.set(x, y, z);
  camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
  camera.updateProjectionMatrix();
  // The populations resolve against a world matrix, and `lookAt` only writes
  // the local quaternion; a frame drawn before this reads last frame's eye.
  camera.updateMatrixWorld(true);
}

/** World `+Y`, or the axis with the least share of a line of sight along it. */
function levelUp({
  position,
  target,
}: IAutoMovieRenderViewerSubjectPose): IAutoMovieVector3 {
  const x: number = Math.abs(target.x - position.x);
  const y: number = Math.abs(target.y - position.y);
  const z: number = Math.abs(target.z - position.z);
  if (AutoMovieGeometryMath.hypot(x, z) > 1e-9 * y)
    return { x: 0, y: 1, z: 0 };
  return x < z ? { x: 1, y: 0, z: 0 } : { x: 0, y: 0, z: 1 };
}
