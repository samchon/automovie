import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";

/*
 * Cholesky factor of a symmetric positive-definite banded matrix, using the
 * standard triangular recurrence. The OSQP reduced systems supply this premise
 * through convex curvature and positive regularization (Stellato et al. 2020,
 * section 3.1). The input stores K(i,i+j) in k[i][j] and is overwritten with U
 * in the same upper-band layout, where K=UᵀU. This is the in-place storage
 * principle documented by LAPACK DPBTF2:
 * https://www.netlib.org/lapack/explore-html/d4/d16/group__pbtf2_ga0dfc5e60d7f185bf4723a1d45eb4f153.html
 *
 * As in DPBTF2, each completed pivot row updates the part of the trailing
 * matrix within its band. Each coefficient still subtracts its products in
 * increasing pivot order, then divides by the corresponding pivot. Paired
 * nonzero entries suffice in the sparse reduced systems: subtracting a zero
 * product cannot change a nonzero or +0 residual. A wide contiguous run of
 * those entries can update the trailing rows directly from the pivot row.
 * Off-diagonal inputs of -0 use the inner-product traversal below to preserve
 * their signed-zero sums.
 * Each finalized off-diagonal value also goes into the packed forward rows.
 *
 * The inherited 1e-300 diagonal-radicand floor is unchanged. It does not
 * validate positive definiteness or certify finite numerical results; the
 * quadratic solver retains its existing factor and residual admission.
 *
 * With `dependent`, the modified factorisation of interior-point methods
 * (Wright 1999, "Modified Cholesky factorizations in interior-point algorithms
 * for linear programming", SIAM J Optim 9:1159): a radicand no more than
 * `dependent` of its own diagonal entry before elimination has lost every digit
 * to cancellation, its row of the system depending on the rows before it to
 * rounding, so its pivot is set to `SKIP` instead, and the step leaves that
 * direction where the other rows put it. An interior method's reduced system
 * grows such rows as its iterates near the solution (a constraint's weight
 * `lambda / t` without bound), where the 1e-300 floor would divide the factor
 * by 1e-150 and overflow it.
 * Parameter matrices: Owned finite canonical upper system and matching preallocated
 * forward rows, with nonnegative integer n/band and compatible row lengths.
 * Parameter dependent: The share of a diagonal entry under which its radicand is
 * taken for a dependent row (`SKIP`); absent, the 1e-300 floor alone.
 * Returns: The same owner storing U and exact mirrored lower coefficients.
 */
export function factorHumanQuadraticBand(
  matrices: IHumanQuadraticWorkspaceFactor,
  dependent?: number,
): IHumanQuadraticWorkspaceFactor {
  const { n, band, system: k, forward, forwardStart }: IHumanQuadraticWorkspaceFactor = matrices;
  if (matrices.mayHaveNegativeZero !== false)
    for (let i: number = 0; i < n; ++i) {
      const row: Float64Array = k[i]!;
      for (let d: number = 1; d < row.length; ++d)
        if (Object.is(row[d], -0))
          return factorWithSignedZeros(matrices, dependent);
    }

  const initial: Float64Array | undefined =
    dependent === undefined ? undefined : new Float64Array(n);
  if (initial !== undefined)
    for (let i: number = 0; i < n; ++i) initial[i] = k[i]![0]!;

  const offsets: Int32Array = new Int32Array(band);
  const terms: Float64Array = new Float64Array(band);
  const updateContiguous: IHumanQuadraticCholeskyUpdate =
    prepareUpdateContiguous(k);
  for (let i: number = 0; i < n; ++i) {
    const row: Float64Array = k[i]!;
    const diagonal: number = row[0]!;
    const pivot: number =
      dependent !== undefined && diagonal <= dependent * initial![i]!
        ? SKIP
        : Math.sqrt(Math.max(diagonal, 1e-300));
    row[0] = pivot;

    let count: number = 0;
    let nonfinite: boolean = false;
    for (let d: number = 1; d < row.length; ++d) {
      const value: number = row[d]! / pivot;
      row[d] = value;
      forward[forwardStart[i + d + 1]! - d] = value;
      if (value === 0) continue;
      offsets[count] = d;
      terms[count++] = value;
      if (!Number.isFinite(value)) nonfinite = true;
    }

    if (nonfinite) {
      // Explicit products retain the former propagation when a factor overflows.
      for (let y: number = 0; y < count; ++y) {
        const to: number = offsets[y]!;
        const right: number = terms[y]!;
        for (let from: number = 1; from <= to; ++from) {
          const target: Float64Array = k[i + from]!;
          target[to - from] = target[to - from]! - right * row[from]!;
        }
      }
    } else if (
      count >= CONTIGUOUS_TERMS &&
      offsets[count - 1]! - offsets[0]! + 1 === count
    ) {
      updateContiguous(row, i, offsets[0]!, offsets[count - 1]! + 1);
    } else {
      for (let x: number = 0; x < count; ++x) {
        const from: number = offsets[x]!;
        const target: Float64Array = k[i + from]!;
        const left: number = terms[x]!;
        for (let y: number = x; y < count; ++y) {
          const offset: number = offsets[y]! - from;
          target[offset] = target[offset]! - terms[y]! * left;
        }
      }
    }
  }
  return matrices;
}

/* The same trailing update over consecutive nonzero offsets. */
function prepareUpdateContiguous(
  system: readonly Float64Array[],
): IHumanQuadraticCholeskyUpdate {
  return (
    row: Float64Array,
    pivot: number,
    first: number,
    end: number,
  ): void => {
    for (let d: number = first; d < end; ++d) {
      const target: Float64Array = system[pivot + d]!;
      const left: number = row[d]!;
      for (let offset: number = 0; offset < end - d; ++offset)
        target[offset] = target[offset]! - row[d + offset]! * left;
    }
  };
}

type IHumanQuadraticCholeskyUpdate = (
  row: Float64Array,
  pivot: number,
  first: number,
  end: number,
) => void;

/* Inner products for systems with negative zero in the off-diagonal band. */
function factorWithSignedZeros(
  matrices: IHumanQuadraticWorkspaceFactor,
  dependent: number | undefined,
): IHumanQuadraticWorkspaceFactor {
  const { n, band, system: k, forward, forwardStart }: IHumanQuadraticWorkspaceFactor = matrices;
  // A row's nonzero entries, packed in the order it finalizes them.
  const nonzero: Int32Array = new Int32Array(band);
  const terms: Float64Array = new Float64Array(band);
  for (let i: number = 0; i < n; ++i) {
    const first: number = Math.max(0, i - band);
    const lower: number = forwardStart[i]!;
    let count: number = 0;
    for (let j: number = first; j < i; ++j) {
      const row: Float64Array = k[j]!;
      let v: number = row[i - j]!;
      const shared: number = j - first;
      const previous: number = forwardStart[j + 1]! - shared;
      if (Object.is(v, -0))
        for (let a: number = 0; a < shared; ++a)
          v -= forward[lower + a]! * forward[previous + a]!;
      else
        for (let c: number = 0; c < count; ++c)
          v -= terms[c]! * forward[previous + nonzero[c]!]!;
      const value: number = v / row[0]!;
      row[i - j] = value;
      forward[lower + shared] = value;
      if (value !== 0) {
        nonzero[count] = shared;
        terms[count++] = value;
      }
    }
    const row: Float64Array = k[i]!;
    const initial: number = row[0]!;
    let diagonal: number = initial;
    for (let c: number = 0; c < count; ++c) {
      const value: number = terms[c]!;
      diagonal -= value * value;
    }
    row[0] =
      dependent !== undefined && diagonal <= dependent * initial
        ? SKIP
        : Math.sqrt(Math.max(diagonal, 1e-300));
  }
  return matrices;
}

/*
 * A dependent row's pivot, the square root of Wright's (1999) huge diagonal
 * 1e64: its factor entries and its step's component vanish to rounding.
 */
const SKIP: number = 1e32;

/* Narrow runs keep the packed update. */
const CONTIGUOUS_TERMS: number = 24;
