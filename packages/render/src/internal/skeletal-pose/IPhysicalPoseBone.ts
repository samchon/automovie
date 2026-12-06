import type * as THREE from "three";

/**
 * One rig bone a physical pose adapter writes, by name.
 */
export interface IPhysicalPoseBone {
  /**
   * The bone's rig name.
   */
  name: string;

  /**
   * The bone's scene object.
   */
  object: THREE.Object3D;
}
