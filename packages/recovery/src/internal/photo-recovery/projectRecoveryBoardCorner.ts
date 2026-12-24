import type { IRecoveryPhotoBoardProjection } from "./IRecoveryPhotoBoardProjection";
import type { IRecoveryPhotoBoardRay } from "./IRecoveryPhotoBoardRay";
import type { IRecoveryPhotoLens } from "./IRecoveryPhotoLens";
import type { IRecoveryPhotoLensModel } from "./IRecoveryPhotoLensModel";
import { resolveRecoveryPhotoLensModel } from "./resolveRecoveryPhotoLensModel";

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
  const { u, v } = sample;
  const [a, b, c] = rotated;
  const fx: number = lens.matrix[0]!;
  const fy: number = lens.matrix[4]!;
  const skew: number = lens.matrix[1]!;
  const local: IRecoveryPhotoLensModel.IDerivative | null = lens.distortion === null
    ? null
    : resolveRecoveryPhotoLensModel(lens.model ?? "brown").differentiate(
        x,
        y,
        lens.distortion,
      );
  const [xx, xy, yx, yy]: readonly [number, number, number, number] = local?.ray ??
    [1, 0, 0, 1];
  const xLens: number[] = freeLens ? [fx * u, 0, v, 1, 0] : [];
  const yLens: number[] = freeLens ? [0, fy * v, 0, 0, 1] : [];
  if (freeLens && local !== null) {
    const [horizontal, vertical] = local.coefficients;
    for (let k: number = 0; k < horizontal.length; ++k) {
      xLens.push(fx * horizontal[k]! + skew * vertical[k]!);
      yLens.push(fy * vertical[k]!);
    }
  }
  const iz: number = 1 / depth;
  const xz: number = -x / depth;
  const yz: number = -y / depth;
  const dx0: number = xz * b;
  const dy0: number = -iz * c + yz * b;
  const dv0: number = yx * dx0 + yy * dy0;
  const dx1: number = iz * c - xz * a;
  const dy1: number = -yz * a;
  const dv1: number = yx * dx1 + yy * dy1;
  const dx2: number = -iz * b;
  const dy2: number = iz * a;
  const dv2: number = yx * dx2 + yy * dy2;
  const dv3: number = yx * iz;
  const dv4: number = yy * iz;
  const dv5: number = yx * xz + yy * yz;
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
