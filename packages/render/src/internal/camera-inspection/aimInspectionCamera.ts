import type { IAutoMovieVector3 } from "@automovie/interface";
import * as THREE from "three";

/**
 * Place an unparented camera and bring its matrices up to date.
 */
export function aimInspectionCamera(
  camera: THREE.Camera,
  position: IAutoMovieVector3,
  target: IAutoMovieVector3,
  up: IAutoMovieVector3,
): void {
  camera.position.set(position.x, position.y, position.z);
  camera.up.set(up.x, up.y, up.z);
  camera.lookAt(target.x, target.y, target.z);
  camera.updateMatrixWorld(true);
}
