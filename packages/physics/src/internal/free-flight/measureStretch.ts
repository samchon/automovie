import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";

/**
 * Find how many times its length a matrix makes a vector at most.
 *
 * It is the root of the greatest eigenvalue of the product of the matrix with itself turned
 * over, which is a root of a cubic with three real ones.
 *
 * @param matrix Three rows of three numbers.
 * @reference Smith, Eigenvalues of a symmetric 3 x 3 matrix, Communications of the ACM 4(4),
 *   1961: the three roots by an angle.
 */
export function measureStretch(matrix: ArrayLike<number>): number {
  const read = (i: number, j: number): number => matrix[i] * matrix[j] +
    matrix[3 +
    i] * matrix[3 +
    j] +
    matrix[6 +
    i] * matrix[6 +
    j];
  const [xx, yy, zz, yz, zx, xy]: readonly number[] = [
    read(0, 0),
    read(1, 1),
    read(2, 2),
    read(1, 2),
    read(2, 0),
    read(0, 1),
  ];
  const mean: number = (xx + yy + zz) / 3;
  const spread: number = Math.sqrt(
    ((xx - mean) ** 2 + (yy - mean) ** 2 + (zz - mean) ** 2 + 2 * (yz * yz + zx * zx + xy * xy)) / 6,
  );
  if (spread === 0) return Math.sqrt(mean);
  const [a, b, c, d, e, f]: readonly number[] = [xx - mean, yy - mean, zz - mean, yz, zx, xy].map(
    (one) => one / spread,
  );
  const half: number = (a * (b * c -
    d * d) - f * (f * c -
    d * e) +
    e * (f * d -
    b * e)) /
    2;
  return Math.sqrt(
    mean + 2 * spread * Math3.cos(Math3.acos(Math.min(1, Math.max(-1, half))) / 3),
  );
}
