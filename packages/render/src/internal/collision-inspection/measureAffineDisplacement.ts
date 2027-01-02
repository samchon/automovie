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
  // The two placement snapshots are fixed across all eight corner reads.
  const xx = second[0]! - first[0]!;
  const xy = second[4]! - first[4]!;
  const xz = second[8]! - first[8]!;
  const tx = second[12]! - first[12]!;
  const yx = second[1]! - first[1]!;
  const yy = second[5]! - first[5]!;
  const yz = second[9]! - first[9]!;
  const ty = second[13]! - first[13]!;
  const zx = second[2]! - first[2]!;
  const zy = second[6]! - first[6]!;
  const zz = second[10]! - first[10]!;
  const tz = second[14]! - first[14]!;
  let largest: number = 0;
  for (let corner: number = 0; corner < 8; ++corner) {
    const x: number = (corner & 1) === 0 ? bounds.min.x : bounds.max.x;
    const y: number = (corner & 2) === 0 ? bounds.min.y : bounds.max.y;
    const z: number = (corner & 4) === 0 ? bounds.min.z : bounds.max.z;
    const dx = xx * x + xy * y + xz * z + tx;
    const dy = yx * x + yy * y + yz * z + ty;
    const dz = zx * x + zy * y + zz * z + tz;
    const square = dx * dx + dy * dy + dz * dz;
    if (square > largest) largest = square;
  }
  return Math.sqrt(largest);
}
