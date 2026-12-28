/**
 * Read the principal values and axes of a symmetric matrix of three rows.
 *
 * Stops as soon as every off-diagonal entry is within {@link OFF_TOLERANCE} of the diagonal scale,
 * so diagonal and nearly diagonal tensors finish without running all 12 sweeps.
 *
 * @reference Golub and Van Loan, Matrix Computations, 4th edition, 2013, section 8.5: the method of Jacobi.
 */
export function readPrincipal(given: ArrayLike<number>): IPrincipal {
  const matrix: Float64Array = Float64Array.from(given);
  const axes: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
  for (let pass: number = 0; pass < PASSES; ++pass) {
    const scale: number = Math.max(
      Math.abs(matrix[0]!),
      Math.abs(matrix[4]!),
      Math.abs(matrix[8]!),
    );
    const limit: number = OFF_TOLERANCE * scale;
    let rotated: boolean = false;
    for (let pair: number = 0; pair < 3; ++pair) {
      const [p, q] = PAIRS[pair]!;
      const off: number = matrix[3 * p + q]!;
      if (Math.abs(off) <= limit) continue;
      rotated = true;
      const half: number = (matrix[4 * q]! - matrix[4 * p]!) / (2 * off);
      const slope: number = (half < 0 ? -1 : 1) /
        (Math.abs(half) + Math.sqrt(half * half + 1));
      const cosine: number = 1 / Math.sqrt(slope * slope + 1);
      const sine: number = slope * cosine;
      for (let k: number = 0; k < 3; ++k) {
        const kp: number = 3 * k + p;
        const kq: number = 3 * k + q;
        const mp: number = matrix[kp]!;
        const mq: number = matrix[kq]!;
        matrix[kp] = cosine * mp - sine * mq;
        matrix[kq] = sine * mp + cosine * mq;
      }
      for (let k: number = 0; k < 3; ++k) {
        const pk: number = 3 * p + k;
        const qk: number = 3 * q + k;
        const mp: number = matrix[pk]!;
        const mq: number = matrix[qk]!;
        matrix[pk] = cosine * mp - sine * mq;
        matrix[qk] = sine * mp + cosine * mq;
      }
      for (let k: number = 0; k < 3; ++k) {
        const kp: number = 3 * k + p;
        const kq: number = 3 * k + q;
        const ap: number = axes[kp]!;
        const aq: number = axes[kq]!;
        axes[kp] = cosine * ap - sine * aq;
        axes[kq] = sine * ap + cosine * aq;
      }
    }
    if (!rotated) break;
  }
  return { values: [matrix[0]!, matrix[4]!, matrix[8]!], axes };
}

/** Off-diagonal pairs of a symmetric 3x3 matrix. */
const PAIRS: readonly (readonly [number, number])[] = [[0, 1], [0, 2], [1, 2]];

/** Maximum Jacobi sweeps (`12`, quadratically convergent). */
const PASSES: number = 12;

/**
 * Dimensionless relative off-diagonal threshold (`1e-10`). Leaves principal values within `1e-10` of
 * scale and non-degenerate axes within `1e-6` rad (for gaps >= `1e-4` of scale).
 */
const OFF_TOLERANCE: number = 1e-10;

/** The axes along which a symmetric matrix only stretches. */
interface IPrincipal {
  /** How much it stretches along each. */
  readonly values: readonly [number, number, number];

  /** The unit axes as the columns of nine numbers row by row. */
  readonly axes: Float64Array;
}
