import type { IAutoMovieRigidTransform } from "@automovie/interface";
import * as THREE from "three";

/** The place and the turn of a matrix that has no scale. */
export function transformOf(matrix: THREE.Matrix4): IAutoMovieRigidTransform {
  const position: THREE.Vector3 = new THREE.Vector3();
  const rotation: THREE.Quaternion = new THREE.Quaternion();
  matrix.decompose(position, rotation, new THREE.Vector3());
  return {
    position: { x: position.x, y: position.y, z: position.z },
    rotation: { x: rotation.x, y: rotation.y, z: rotation.z, w: rotation.w },
  };
}
