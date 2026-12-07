import * as THREE from "three";

/**
 * Barycentric coordinates of a point on a triangle of a snapshot, by the
 * projection onto the triangle's plane. A triangle with no area gives its
 * first corner the whole weight.
 */
export function inspectionBarycentric(
  positions: readonly number[],
  triangle: number,
  point: THREE.Vector3,
): number[] {
  const at: number = triangle * 9;
  const a: THREE.Vector3 = new THREE.Vector3(
    positions[at]!,
    positions[at + 1]!,
    positions[at + 2]!,
  );
  const ab: THREE.Vector3 = new THREE.Vector3(
    positions[at + 3]!,
    positions[at + 4]!,
    positions[at + 5]!,
  ).sub(a);
  const ac: THREE.Vector3 = new THREE.Vector3(
    positions[at + 6]!,
    positions[at + 7]!,
    positions[at + 8]!,
  ).sub(a);
  const ap: THREE.Vector3 = new THREE.Vector3().subVectors(point, a);
  const d00: number = ab.dot(ab);
  const d01: number = ab.dot(ac);
  const d11: number = ac.dot(ac);
  const d20: number = ap.dot(ab);
  const d21: number = ap.dot(ac);
  const denominator: number = d00 * d11 - d01 * d01;
  if (denominator === 0) return [1, 0, 0];
  const v: number = (d11 * d20 - d01 * d21) / denominator;
  const w: number = (d00 * d21 - d01 * d20) / denominator;
  return [1 - v - w, v, w];
}
