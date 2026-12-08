import * as THREE from "three";

import type { ITriangleDistanceScratch } from "./ITriangleDistanceScratch";

/** Allocate one reusable scratch bundle for triangle-triangle distance checks. */
export function createTriangleDistanceScratch(): ITriangleDistanceScratch {
  return {
    sv0: new THREE.Vector3(),
    sv1: new THREE.Vector3(),
    sv2: new THREE.Vector3(),
    tv0: new THREE.Vector3(),
    tv1: new THREE.Vector3(),
    tv2: new THREE.Vector3(),
    vec: new THREE.Vector3(),
    p: new THREE.Vector3(),
    q: new THREE.Vector3(),
    v: new THREE.Vector3(),
    z: new THREE.Vector3(),
    scratchT: new THREE.Vector3(),
    scratchTmp: new THREE.Vector3(),
    sn: new THREE.Vector3(),
    tn: new THREE.Vector3(),
  };
}
