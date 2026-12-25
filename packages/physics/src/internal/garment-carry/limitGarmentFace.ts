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
  const { most, least, along: [x, y], first, second } = measureGarmentStretch(
    positions,
    face,
  );
  const { corners, flat, limit } = face;
  if (most <= limit) return;
  // What each of the two directions gives back, on the axes of the pattern.
  const [p, q] = [1 - limit / most, least > limit ? 1 - limit / least : 0];
  const [xx, xy, yy] = [
    p * x * x + q * y * y,
    (p - q) * x * y,
    p * y * y + q * x * x,
  ];
  for (let axis: number = 0; axis < 3; ++axis) {
    const [u, v] = [first[axis]!, second[axis]!];
    const [du, dv] = [u * xx + v * xy, u * xy + v * yy];
    const [toB, toC] = [
      du * flat[0] + dv * flat[2],
      du * flat[1] + dv * flat[3],
    ];
    const middle: number = (toB + toC) / 3;
    positions[3 * corners[0] + axis]! += middle;
    positions[3 * corners[1] + axis]! += middle - toB;
    positions[3 * corners[2] + axis]! += middle - toC;
  }
}
