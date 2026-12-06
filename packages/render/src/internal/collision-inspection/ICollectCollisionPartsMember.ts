import * as THREE from "three";

/**
 * One part of a hinged model and the index of its rigid group.
 */
export interface ICollectCollisionPartsMember {
  part: THREE.Object3D;
  group: number;
}
