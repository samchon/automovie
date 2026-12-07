import * as THREE from "three";

/**
 * Three's own `InstancedMesh.getMatrixAt`, against which an overridden reader
 * is detected.
 */
export const STOCK_GET_MATRIX_AT: THREE.InstancedMesh["getMatrixAt"] =
  THREE.InstancedMesh.prototype.getMatrixAt;
