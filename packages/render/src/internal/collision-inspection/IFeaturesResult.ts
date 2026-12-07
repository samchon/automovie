import * as THREE from "three";

/** The feature points of a surface and the thickness they span, metres. */
export interface IFeaturesResult {
  points: THREE.Vector3[];
  thickness: number;
}
