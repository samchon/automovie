import type * as THREE from "three";

/** The cross section of a cord at one of its points. */
export interface ICordFrame {
  readonly place: THREE.Vector3;
  readonly tangent: THREE.Vector3;
  readonly normal: THREE.Vector3;
  readonly binormal: THREE.Vector3;

  /** Length of the cord up to this point, metres. */
  readonly length: number;
}
