import * as THREE from "three";

/** Mirrors x. It is its own inverse, so it undoes the mirroring of an object. */
export const MIRROR_X: THREE.Matrix4 = new THREE.Matrix4().makeScale(-1, 1, 1);
