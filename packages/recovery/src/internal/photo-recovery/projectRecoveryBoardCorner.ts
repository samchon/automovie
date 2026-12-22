import type { IRecoveryPhotoBoardProjection } from "./IRecoveryPhotoBoardProjection";
import type { IRecoveryPhotoBoardRay } from "./IRecoveryPhotoBoardRay";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";

/**
 * Differentiate the accepted ray in the left rotation chart.
 *
 * For rotated site a, a rotation about eᵢ adds eᵢ × a. Divide by depth
 * after subtracting the normalized coordinate times the depth increment.
 * Board sites are surveyed constants. Validation lenses are fixed too.
 */
export function projectRecoveryBoardCorner(
  ray: IRecoveryPhotoBoardRay,
  lens: IRecoveryPhotoLens,
  freeLens: boolean,
): IRecoveryPhotoBoardProjection | null {
  const { x, y, depth, rotated, sample } = ray;
  const { u, v, brown } = sample;
  const [a, b, c] = rotated;
  const fx: number = lens.matrix[0]!;
  const fy: number = lens.matrix[4]!;
  const skew: number = lens.matrix[1]!;
  let xx: number = 1;
  let xy: number = 0;
  let yy: number = 1;
  const xLens: number[] = freeLens ? [fx * u, 0, v, 1, 0] : [];
  const yLens: number[] = freeLens ? [0, fy * v, 0, 0, 1] : [];
  if (brown !== null) {
    const { r2, r4, radial, cross, horizontal, vertical } = brown;
    const [k1, k2, p1, p2] = lens.distortion!;
    const slope: number = 2 * (k1 + 2 * k2 * r2);
    xx = radial + slope * x * x + 2 * p1 * y + 6 * p2 * x;
    xy = slope * x * y + 2 * p1 * x + 2 * p2 * y;
    yy = radial + slope * y * y + 6 * p1 * y + 2 * p2 * x;
    if (freeLens) {
      xLens.push(
        (fx * x + skew * y) * r2,
        (fx * x + skew * y) * r4,
        fx * cross + skew * vertical,
        fx * horizontal + skew * cross,
      );
      yLens.push(fy * y * r2, fy * y * r4, fy * vertical, fy * cross);
    }
  }
  const iz: number = 1 / depth;
  const xz: number = -x / depth;
  const yz: number = -y / depth;
  const dx0: number = xz * b;
  const dy0: number = -iz * c + yz * b;
  const dv0: number = xy * dx0 + yy * dy0;
  const dx1: number = iz * c - xz * a;
  const dy1: number = -yz * a;
  const dv1: number = xy * dx1 + yy * dy1;
  const dx2: number = -iz * b;
  const dy2: number = iz * a;
  const dv2: number = xy * dx2 + yy * dy2;
  const dv3: number = xy * iz;
  const dv4: number = yy * iz;
  const dv5: number = xy * xz + yy * yz;
  const xRow: number[] = [
    fx * (xx * dx0 + xy * dy0) + skew * dv0,
    fx * (xx * dx1 + xy * dy1) + skew * dv1,
    fx * (xx * dx2 + xy * dy2) + skew * dv2,
    fx * (xx * iz) + skew * dv3,
    fx * (xy * iz) + skew * dv4,
    fx * (xx * xz + xy * yz) + skew * dv5,
  ];
  const yRow: number[] = [
    fy * dv0,
    fy * dv1,
    fy * dv2,
    fy * dv3,
    fy * dv4,
    fy * dv5,
  ];
  // Detects arithmetic overflow in the analytic pose and lens Jacobian rows.
  for (let i: number = 0; i < 6; i++)
    if (Math.abs(xRow[i]!) === Infinity || Math.abs(yRow[i]!) === Infinity)
      return null;
  for (let i: number = 0; i < xLens.length; i++)
    if (Math.abs(xLens[i]!) === Infinity || Math.abs(yLens[i]!) === Infinity)
      return null;
  return { pose: [xRow, yRow], lens: [xLens, yLens] };
}
