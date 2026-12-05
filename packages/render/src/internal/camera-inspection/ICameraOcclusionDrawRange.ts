import * as THREE from "three";

/**
 * Conservative clip-space interval of a drawable's world envelope.
 */
export interface ICameraOcclusionDrawRange {
  /**
   * Left, bottom and near extents in divided clip coordinates.
   */
  min: THREE.Vector3;

  /**
   * Right, top and far extents in divided clip coordinates.
   */
  max: THREE.Vector3;
}
