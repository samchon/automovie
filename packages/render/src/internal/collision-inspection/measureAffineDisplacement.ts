import type * as THREE from "three";

/**
 * Largest distance a point of `bounds` lies between its places under two affine
 * transforms.
 *
 * The difference of two affine transforms is affine, and the length of an
 * affine image is convex, so it is largest at a corner of the box.
 */
export function measureAffineDisplacement(
  bounds: THREE.Box3,
  first: ArrayLike<number>,
  second: ArrayLike<number>,
): number {
  let largest: number = 0;
  for (let corner: number = 0; corner < 8; ++corner) {
    const x: number = (corner & 1) === 0 ? bounds.min.x : bounds.max.x;
    const y: number = (corner & 2) === 0 ? bounds.min.y : bounds.max.y;
    const z: number = (corner & 4) === 0 ? bounds.min.z : bounds.max.z;
    let square: number = 0;
    for (let row: number = 0; row < 3; ++row) {
      const delta: number =
        (second[row]! - first[row]!) * x +
        (second[row + 4]! - first[row + 4]!) * y +
        (second[row + 8]! - first[row + 8]!) * z +
        (second[row + 12]! - first[row + 12]!);
      square += delta * delta;
    }
    if (square > largest) largest = square;
  }
  return Math.sqrt(largest);
}
