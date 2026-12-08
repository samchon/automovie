import type * as THREE from "three";

/** Reusable scratch vectors for zero-allocation triangle-triangle distance queries. */
export interface ITriangleDistanceScratch {
  readonly sv0: THREE.Vector3;
  readonly sv1: THREE.Vector3;
  readonly sv2: THREE.Vector3;
  readonly tv0: THREE.Vector3;
  readonly tv1: THREE.Vector3;
  readonly tv2: THREE.Vector3;
  readonly vec: THREE.Vector3;
  readonly p: THREE.Vector3;
  readonly q: THREE.Vector3;
  readonly v: THREE.Vector3;
  readonly z: THREE.Vector3;
  readonly scratchT: THREE.Vector3;
  readonly scratchTmp: THREE.Vector3;
  readonly sn: THREE.Vector3;
  readonly tn: THREE.Vector3;
}
