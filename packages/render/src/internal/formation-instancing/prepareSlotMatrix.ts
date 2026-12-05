import * as THREE from "three";

/**
 * Prepare the fixed group-local rotation of a slot. The instance writer
 * supplies its live translation from the current spacing or arrangement.
 */
export function prepareSlotMatrix(facingDeg: number): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationFromQuaternion(
    new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 1, 0),
      THREE.MathUtils.degToRad(facingDeg),
    ),
  );
}
