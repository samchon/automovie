import * as THREE from "three";

/**
 * The shaft and four head lines of one arrow, as ten xyz points taken in pairs.
 */
export function arrowLines(
  origins: readonly number[],
  vectors: readonly number[],
  i: number,
): number[] {
  const origin: THREE.Vector3 = new THREE.Vector3().fromArray(origins, i * 3);
  const vector: THREE.Vector3 = new THREE.Vector3().fromArray(vectors, i * 3);
  const tip: THREE.Vector3 = origin.clone().add(vector);
  const length: number = vector.length();
  const out: number[] = [...origin.toArray(), ...tip.toArray()];

  // A zero vector has no direction, so its head collapses onto its tip.
  if (length === 0) {
    for (let s: number = 0; s < 4; s++)
      out.push(...tip.toArray(), ...tip.toArray());
    return out;
  }
  const along: THREE.Vector3 = vector.clone().divideScalar(length);
  const helper: THREE.Vector3 =
    Math.abs(along.y) < 0.9
      ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(1, 0, 0);
  const side: THREE.Vector3 = new THREE.Vector3()
    .crossVectors(along, helper)
    .normalize();
  const other: THREE.Vector3 = new THREE.Vector3().crossVectors(along, side);
  const back: THREE.Vector3 = tip.clone().addScaledVector(along, -length / 4);
  for (const direction of [side, other])
    for (const sign of [1, -1])
      out.push(
        ...tip.toArray(),
        ...back
          .clone()
          .addScaledVector(direction, (sign * length) / 8)
          .toArray(),
      );
  return out;
}
