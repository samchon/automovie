import type * as THREE from "three";

/**
 * One prop joint's rest placement, restored before every frame.
 */
export interface IJointRest {
  /**
   * Joint object mutated by playback and restored before the next sample.
   */
  object: THREE.Object3D;

  /**
   * Owned clone of the joint's rest-local metre translation.
   */
  position: THREE.Vector3;

  /**
   * Owned clone of the rest-local orientation.
   */
  quaternion: THREE.Quaternion;

  /**
   * Owned clone of its dimensionless rest-local scale.
   */
  scale: THREE.Vector3;
}
