import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type * as THREE from "three";

/** Place a node at the rigid transform and refresh a self-composed matrix. */
export function put(
  node: THREE.Object3D,
  { position, rotation }: IAutoMovieRigidTransform,
): void {
  node.position.copy(position);
  node.quaternion.copy(rotation);
  // A node that composes its own matrix no more gets it written.
  if (!node.matrixAutoUpdate) node.updateMatrix();
}
