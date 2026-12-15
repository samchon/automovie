import type { IAutoMovieRigLocalTransform } from "@automovie/interface";
import type * as THREE from "three";

/**
 * Copy absolute TR and unit scale, then refresh even a manual local matrix.
 */
export function writeRigLocal(
  target: THREE.Object3D,
  local: IAutoMovieRigLocalTransform,
): void {
  target.position.set(...local.translation);
  target.quaternion.set(...local.rotation);
  target.scale.set(1, 1, 1);
  target.updateMatrix();
}
