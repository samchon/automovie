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
  const xRow: number[] = [];
  const yRow: number[] = [];
  function column(dx: number, dy: number): void {
    const dv: number = xy * dx + yy * dy;
    xRow.push(fx * (xx * dx + xy * dy) + skew * dv);
    yRow.push(fy * dv);
  }
  const iz: number = 1 / depth;
  const xz: number = -x / depth;
  const yz: number = -y / depth;
  column(xz * b, -iz * c + yz * b);
  column(iz * c - xz * a, -yz * a);
  column(-iz * b, iz * a);
  column(iz, 0);
  column(0, iz);
  column(xz, yz);
  // Detects arithmetic overflow in the analytic pose and lens Jacobian rows.
  if (
    [xRow, yRow, xLens, yLens].some((row: number[]): boolean =>
      row.some((value: number): boolean => Math.abs(value) === Infinity),
    )
  )
    return null;
  return { pose: [xRow, yRow], lens: [xLens, yLens] };
}
