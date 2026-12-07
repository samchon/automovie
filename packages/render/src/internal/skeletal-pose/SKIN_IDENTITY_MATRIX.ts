import * as THREE from "three";

/**
 * The identity a missing bone or bone inverse stands for in the joint table,
 * as three's own skinning shader reads it. Never written.
 */
export const SKIN_IDENTITY_MATRIX: THREE.Matrix4 = new THREE.Matrix4();
