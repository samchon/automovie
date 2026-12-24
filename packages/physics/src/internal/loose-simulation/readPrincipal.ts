/**
 * Read the principal values and axes of a symmetric matrix of three rows.
 *
 * @reference Golub and Van Loan, Matrix Computations, 4th edition, 2013, section 8.5: the method of Jacobi.
 */
export function readPrincipal(given: ArrayLike<number>): IPrincipal {
  const matrix: Float64Array = Float64Array.from(given);
  const axes: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
  for (let pass: number = 0; pass < PASSES; ++pass)
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      const off: number = matrix[3 * p + q];
      if (off === 0) continue;
      const half: number = (matrix[4 * q] - matrix[4 * p]) / (2 * off);
      const slope: number = (half < 0 ? -1 : 1) /
        (Math.abs(half) +
        Math.sqrt(half * half + 1));
      const cosine: number = 1 / Math.sqrt(slope * slope + 1);
      const sine: number = slope * cosine;
      for (let k: number = 0; k < 3; ++k)
        [matrix[3 * k + p], matrix[3 * k + q]] = [cosine * matrix[3 * k + p] - sine * matrix[3 * k + q], sine * matrix[3 * k + p] + cosine * matrix[3 * k + q]];
      for (let k: number = 0; k < 3; ++k)
        [matrix[3 * p + k], matrix[3 * q + k]] = [cosine * matrix[3 * p + k] - sine * matrix[3 * q + k], sine * matrix[3 * p + k] + cosine * matrix[3 * q + k]];
      for (let k: number = 0; k < 3; ++k)
        [axes[3 * k + p], axes[3 * k + q]] = [cosine * axes[3 * k + p] - sine * axes[3 * k + q], sine * axes[3 * k + p] + cosine * axes[3 * k + q]];
    }
  return { values: [matrix[0], matrix[4], matrix[8]], axes };
}

/** Turns after which nothing is left beside the diagonal. Each pass squares what is left. */
const PASSES: number = 12;

/** The axes along which a symmetric matrix only stretches. */
interface IPrincipal {
  /** How much it stretches along each. */
  readonly values: readonly [number, number, number];

  /** The unit axes as the columns of nine numbers row by row. */
  readonly axes: Float64Array;
}
