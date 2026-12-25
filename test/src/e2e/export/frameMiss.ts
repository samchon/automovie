import * as THREE from "three";

/**
 * The farthest that a point which a frame carries can lie from its source: the way between both
 * origins and the chord of the turn between them at its radius.
 *
 * @param radius Metres from the frame to its farthest point.
 */
export function frameMiss(
  expected: THREE.Matrix4,
  actual: THREE.Matrix4,
  radius: number,
): number {
  const angle: number = new THREE.Quaternion().setFromRotationMatrix(expected)
    .angleTo(new THREE.Quaternion().setFromRotationMatrix(actual));
  return new THREE.Vector3().setFromMatrixPosition(expected).distanceTo(new THREE.Vector3().setFromMatrixPosition(actual)) +
    2 * radius * Math.sin(angle / 2);
}
