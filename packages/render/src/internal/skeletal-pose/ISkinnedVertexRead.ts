import type * as THREE from "three";

export interface ISkinnedVertexRead {
  read(index: number, target: THREE.Vector3): THREE.Vector3;
  tolerance: number;
}
