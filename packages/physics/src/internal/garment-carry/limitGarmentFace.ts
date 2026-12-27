import type { IGarmentFaceLimit } from "./IGarmentFaceLimit";
import { measureGarmentStretch } from "./measureGarmentStretch";

/**
 * Shorten the material directions of a face that are longer than its limit,
 * about the middle of the face.
 *
 * @reference H. Wang et al., Multi-resolution isotropic strain limiting, ACM
 *   Trans. Graph. 29(6), 2010: the singular values of a face's deformation are
 *   cut at the limit and its corners moved to match. The faces are taken one
 *   after another, and `prepareGarmentPatches` is the coarse resolution.
 */
export function limitGarmentFace(
  positions: Float64Array,
  face: IGarmentFaceLimit,
): void {
  const { most, least, off, half, xy, px, py, pz, qx, qy, qz } = measureGarmentStretch(
    positions,
    face,
  );
  const { corners, flat, limit } = face;
  if (most <= limit) return;
  // The products of the longest direction on the pattern, by the double angle. A face that is drawn out alike has none.
  const own: number = half > 0 ? (1 + off / half) / 2 : 1;
  const both: number = half > 0 ? xy / (2 * half) : 0;
  // What each of the two directions gives back, on the axes of the pattern.
  const first: number = 1 - limit / most;
  const second: number = least > limit ? 1 - limit / least : 0;
  const backX: number = first * own + second * (1 - own);
  const backXY: number = (first - second) * both;
  const backY: number = first * (1 - own) + second * own;
  give(0, px, qx);
  give(1, py, qy);
  give(2, pz, qz);

  function give(axis: number, u: number, v: number): void {
    const du: number = u * backX + v * backXY;
    const dv: number = u * backXY + v * backY;
    const toB: number = du * flat[0] + dv * flat[2];
    const toC: number = du * flat[1] + dv * flat[3];
    const middle: number = (toB + toC) / 3;
    positions[3 * corners[0] + axis]! += middle;
    positions[3 * corners[1] + axis]! += middle - toB;
    positions[3 * corners[2] + axis]! += middle - toC;
  }
}
