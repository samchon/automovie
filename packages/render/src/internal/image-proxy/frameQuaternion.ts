import * as THREE from "three";

/** Orientation whose forward axis is `dir` and whose up axis is as close to `up` as possible. */
export function frameQuaternion(
  dir: { readonly x: number; readonly y: number; readonly z: number },
  up: { readonly x: number; readonly y: number; readonly z: number },
): THREE.Quaternion {
  const zAxis: THREE.Vector3 = new THREE.Vector3(dir.x, dir.y, dir.z).normalize();
  const yAxis: THREE.Vector3 = new THREE.Vector3(up.x, up.y, up.z).normalize();
  const xAxis: THREE.Vector3 = new THREE.Vector3()
    .crossVectors(yAxis, zAxis)
    .normalize();
  yAxis.crossVectors(zAxis, xAxis).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis),
  );
}
