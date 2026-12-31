import * as THREE from "three";

/**
 * Create a closed bar along x whose section is one half of the unit square in y and z, below its
 * diagonal or above it. Its bounds are those of the whole square, so no box tells the halves apart.
 */
export function createCollisionPrismGeometry(
  from: number,
  to: number,
  half: "below" | "above" = "below",
): THREE.BufferGeometry {
  const section: readonly (readonly [number, number])[] =
    half === "below" ? [[0, 0], [1, 0], [0, 1]] : [[1, 1], [0, 1], [1, 0]];
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [from, to].flatMap((x) => section.flatMap(([y, z]) => [x, y, z])),
      3,
    ),
  );
  geometry.setIndex([0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4, 2, 0, 3, 2, 3, 5]);
  return geometry;
}
