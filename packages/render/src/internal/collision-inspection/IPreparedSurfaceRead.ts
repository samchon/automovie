import * as THREE from "three";

/** A prepared posed-vertex reader and the error bound of its reads. */
export interface IPreparedSurfaceRead {
  pose(vertex: number, target: THREE.Vector3): THREE.Vector3;
  error: number;
}
