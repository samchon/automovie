import type { ISkinMatrixReach } from "./ISkinMatrixReach";

/**
 * Measure an affine matrix stored by columns at `at`.
 *
 * The greatest eigenvalue of the Gram matrix of the columns is at most its mean diagonal plus the
 * Frobenius norm of the rest. That is exact for a rotation with one scale.
 */
export function measureSkinMatrix(
  e: ArrayLike<number>,
  at: number,
): ISkinMatrixReach {
  const ax: number = e[at]!;
  const ay: number = e[at + 1]!;
  const az: number = e[at + 2]!;
  const bx: number = e[at + 4]!;
  const by: number = e[at + 5]!;
  const bz: number = e[at + 6]!;
  const cx: number = e[at + 8]!;
  const cy: number = e[at + 9]!;
  const cz: number = e[at + 10]!;
  const tx: number = e[at + 12]!;
  const ty: number = e[at + 13]!;
  const tz: number = e[at + 14]!;
  const aa: number = ax * ax + ay * ay + az * az;
  const bb: number = bx * bx + by * by + bz * bz;
  const cc: number = cx * cx + cy * cy + cz * cz;
  const ab: number = ax * bx + ay * by + az * bz;
  const ac: number = ax * cx + ay * cy + az * cz;
  const bc: number = bx * cx + by * cy + bz * cz;
  const mean: number = (aa + bb + cc) / 3;
  const rest: number =
    (aa - mean) * (aa - mean) +
    (bb - mean) * (bb - mean) +
    (cc - mean) * (cc - mean) +
    2 * (ab * ab + ac * ac + bc * bc);
  return {
    norm: Math.sqrt(mean + Math.sqrt(rest)),
    size: Math.sqrt(aa + bb + cc),
    shift: Math.sqrt(tx * tx + ty * ty + tz * tz),
  };
}
