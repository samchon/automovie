import {
  AutoMovieGeometryExactPolynomialsOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix3,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";

/**
 * Find every essential matrix that five pairs of viewing rays allow.
 *
 * Each pair gives one linear equation, so the matrix lies in a space of four
 * dimensions, `E = x X + y Y + z Z + W`. The determinant and the trace condition
 * of an essential matrix are ten cubic equations in `x`, `y` and `z`. Eliminating
 * the ten highest monomials leaves a polynomial of degree ten in `z` alone, as
 * Nistér describes. Newton steps on the ten equations then remove the rounding
 * of the elimination.
 *
 * The points may lie on a plane. Rays that differ by a rotation only allow a
 * whole family of matrices, for which nothing or arbitrary members are found.
 *
 * @param first Rays of the first camera, in its frame.
 * @param second Paired rays of the second camera, in its frame.
 * @returns Row-major matrices of unit norm with `second E first = 0`.
 * @see https://doi.org/10.1109/TPAMI.2004.17
 */
export function solveRecoveryFivePointEssential(
  first: readonly Readonly<AutoMovieVector3Tuple>[],
  second: readonly Readonly<AutoMovieVector3Tuple>[],
  maxSweeps: number,
): number[][] {
  const rows: number[][] = first.map(
    (a: Readonly<AutoMovieVector3Tuple>, i: number): number[] =>
      second[i]!.flatMap((b: number): number[] =>
        a.map((value: number): number => b * value),
      ),
  );
  const factors: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
    rows,
    maxSweeps,
  );
  if (factors.numericalRank !== 5) return [];
  const basis: readonly (readonly number[])[] = factors.rightColumns.slice(
    5,
    9,
  );
  const found: number[][] = [];
  if (!solveChart(basis, found) || found.length === 0) {
    // Collinear image points leave an entire column unconstrained in a
    // suitable frame. Changing affine charts cannot restore the lost pivots.
    for (const rays of [first, second]) {
      const span: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
        rays,
        maxSweeps,
      );
      if (span.numericalRank === 2) {
        const transpose: boolean = rays === second;
        const solutions: number[][] = completeRayPlane(
          transpose ? basis.map(AutoMovieGeometryMatrix3.transpose) : basis,
          span.rightColumns,
          maxSweeps,
        );
        return transpose
          ? solutions.map(AutoMovieGeometryMatrix3.transpose)
          : solutions;
      }
    }
    for (let shift: number = 1; shift < 4; ++shift) {
      solveChart(
        [
          basis[shift % 4]!,
          basis[(shift + 1) % 4]!,
          basis[(shift + 2) % 4]!,
          basis[(shift + 3) % 4]!,
        ],
        found,
      );
    }
  }
  return found;
}

/**
 * Complete the two columns fixed by five independent incidences in a ray plane.
 *
 * In the plane's orthonormal frame only six entries occur, so all projections
 * of the nullspace onto those entries are proportional. Keep the largest.
 * The last column must lift the smaller singular value to the larger one
 * without increasing the rank. Either sign gives the same outer product.
 */
function completeRayPlane(
  basis: readonly (readonly number[])[],
  frame: readonly (readonly number[])[],
  maxSweeps: number,
): number[][] {
  const { apply } = AutoMovieGeometryMatrix3;
  let columns: number[][] = [];
  let largest: number = 0;
  for (const matrix of basis) {
    const a: AutoMovieVector3Tuple = apply(matrix, frame[0]!);
    const b: AutoMovieVector3Tuple = apply(matrix, frame[1]!);
    const size: number = AutoMovieGeometrySolidVector.dot(a, a) +
      AutoMovieGeometrySolidVector.dot(b, b);
    if (size > largest) {
      largest = size;
      columns = a.map((value: number, i: number): number[] => [value, b[i]!]);
    }
  }
  const factors: IAutoMovieSingularDecomposition = decomposeRecoveryMatrix(
    columns,
    maxSweeps,
  );
  if (factors.numericalRank < 2) return [];
  const high: number = factors.singularValues[0]!;
  const low: number = factors.singularValues[1]!;
  const gap: number = high - low;
  const lengths: number[] = gap <= high * factors.relativeNullCutoff
    ? [0]
    : [Math.sqrt(gap * (high + low)), -Math.sqrt(gap * (high + low))];
  return lengths.map((length: number): number[] =>
    columns.flatMap((row: number[], i: number): number[] =>
      frame[0]!.map((x: number, j: number): number =>
        (row[0]! * x + row[1]! * frame[1]![j]! +
          length * factors.leftColumns[1]![i]! * frame[2]![j]!) /
        (Math.SQRT2 * high),
      ),
    ),
  );
}

/**
 * Solve Nistér's ten-equation elimination in one affine chart
 * `E = x B0 + y B1 + z B2 + B3` of the four-dimensional nullspace.
 *
 * Returns `false` when a near-zero leading coefficient, degenerate pivot, large
 * coordinate or rejected polish indicates that a solution may lie near the
 * chart's hyperplane at infinity (`c3 = 0`), signalling the caller to cover the
 * remaining three cyclic charts of `RP^3`.
 */
function solveChart(
  basis: readonly (readonly number[])[],
  found: number[][],
): boolean {
  const equations: Float64Array = createEssentialEquations(basis);
  const reduced = reduceRows(equations.slice());
  if (reduced === null) return false;
  // The rows of x²z and x², of y²z and y², and of xyz and xy differ by a factor
  // z in their leading terms, which subtraction removes.
  const pairs: number[][][] = [4, 6, 8].map((at: number): number[][] => {
    const uOff: number = at * 20 + 10;
    const lOff: number = (at + 1) * 20 + 10;
    const rows: Float64Array = reduced.rows;
    return [
      [
        rows[uOff + 2]!,
        rows[uOff + 1]! - rows[lOff + 2]!,
        rows[uOff]! - rows[lOff + 1]!,
        -rows[lOff]!,
      ],
      [
        rows[uOff + 5]!,
        rows[uOff + 4]! - rows[lOff + 5]!,
        rows[uOff + 3]! - rows[lOff + 4]!,
        -rows[lOff + 3]!,
      ],
      [
        rows[uOff + 9]!,
        rows[uOff + 8]! - rows[lOff + 9]!,
        rows[uOff + 7]! - rows[lOff + 8]!,
        rows[uOff + 6]! - rows[lOff + 7]!,
        -rows[lOff + 6]!,
      ],
    ];
  });
  const [p, q, r]: number[][][] = pairs;
  const determinant: number[] = addPowers([
    [multiplyPowers(p![0]!, minorPowers(q![1]!, r![2]!, q![2]!, r![1]!)), 1],
    [multiplyPowers(p![1]!, minorPowers(q![0]!, r![2]!, q![2]!, r![0]!)), -1],
    [multiplyPowers(p![2]!, minorPowers(q![0]!, r![1]!, q![1]!, r![0]!)), 1],
  ]);
  const largest: number = Math.max(...determinant.map(Math.abs));
  // An overflowed determinant fails the acceptance.
  const solvable: boolean = largest > 0 && largest < Infinity;
  if (!solvable) return false;
  let clean: boolean =
    reduced.conditioned &&
    Math.abs(determinant[determinant.length - 1]!) > 1e-6 * largest;
  for (const z of findRealRoots(determinant)) {
    if (Math.abs(z) > 2) clean = false;
    // The null vector of the three rows at z holds x, y and 1.
    const lines: AutoMovieVector3Tuple[] = pairs.map((
      row: number[][],
    ): AutoMovieVector3Tuple =>
      row.map((powers: number[]): number => powers.reduceRight((
        sum: number,
        value: number,
      ): number => sum * z + value, 0)) as AutoMovieVector3Tuple,
    );
    const { cross, dot } = AutoMovieGeometrySolidVector;
    const crossed: AutoMovieVector3Tuple = [cross(lines[0]!, lines[1]!), cross(lines[1]!, lines[2]!), cross(lines[2]!, lines[0]!)].reduce(
      (
        best: AutoMovieVector3Tuple,
        value: AutoMovieVector3Tuple,
      ): AutoMovieVector3Tuple => (dot(value, value) > dot(best, best)
        ? value
        : best),
    );
    if (crossed[2] === 0) {
      clean = false;
      continue;
    }
    const point: AutoMovieVector3Tuple | null = polish(equations, [
      crossed[0] / crossed[2],
      crossed[1] / crossed[2],
      z,
    ]);
    if (point === null) {
      clean = false;
      continue;
    }
    if (Math.abs(point[0]) > 2 || Math.abs(point[1]) > 2) clean = false;
    const matrix: number[] = basis[0]!.map(
      (value: number, i: number): number => point[0] * value + point[1] * basis[1]![i]! + point[2] * basis[2]![i]! + basis[3]![i]!,
    );
    let norm: number = 0;
    for (let i: number = 0; i < matrix.length; ++i)
      norm = AutoMovieGeometryMath.hypot(norm, matrix[i]!);
    const unit: number[] = matrix.map((value: number): number => value / norm);
    const known: boolean = found.some(
      (other: number[]): boolean =>
        1 - Math.abs(other.reduce((
          sum: number,
          value: number,
          i: number,
        ): number => sum + value * unit[i]!, 0)) <= Number.EPSILON * 8,
    );
    if (!known) found.push(unit);
  }
  return clean;
}

/** The ten cubic equations over `MONOMIALS`, stored as a flat 10x20 `Float64Array`. */
function createEssentialEquations(
  basis: readonly (readonly number[])[],
): Float64Array {
  const b0: readonly number[] = basis[0]!;
  const b1: readonly number[] = basis[1]!;
  const b2: readonly number[] = basis[2]!;
  const b3: readonly number[] = basis[3]!;
  // Flat 9x4 table of linear coefficients for E[row, col].
  const entries: Float64Array = new Float64Array(36);
  for (let idx: number = 0; idx < 9; idx++) {
    const off: number = idx * 4;
    entries[off] = b0[idx]!;
    entries[off + 1] = b1[idx]!;
    entries[off + 2] = b2[idx]!;
    entries[off + 3] = b3[idx]!;
  }

  // Flat 9x10 table of quadratic coefficients for (E E^T)[i, j].
  const square: Float64Array = new Float64Array(90);
  for (let i: number = 0; i < 3; i++) {
    for (let j: number = 0; j < 3; j++) {
      const dstOff: number = (3 * i + j) * 10;
      for (let k: number = 0; k < 3; k++) {
        const aOff: number = (3 * i + k) * 4;
        const bOff: number = (3 * j + k) * 4;
        for (let u: number = 0; u < 4; u++) {
          const av: number = entries[aOff + u]!;
          const rowMap: number = u * 4;
          for (let v: number = 0; v < 4; v++) {
            const target: number = LIN_LIN_TO_QUAD[rowMap + v]!;
            square[dstOff + target] =
              square[dstOff + target]! + av * entries[bOff + v]!;
          }
        }
      }
    }
  }

  // trace(E E^T) = square[0] + square[4] + square[8].
  const trace: Float64Array = new Float64Array(10);
  for (let q: number = 0; q < 10; q++)
    trace[q] = square[q]! + square[40 + q]! + square[80 + q]!;

  // Ten cubic equations over the 20 monomials (flat 10x20).
  const equations: Float64Array = new Float64Array(200);
  for (let i: number = 0; i < 3; i++) {
    for (let j: number = 0; j < 3; j++) {
      const eqOff: number = (3 * i + j) * 20;
      for (let k: number = 0; k < 3; k++) {
        const qOff: number = (3 * i + k) * 10;
        const eOff: number = (3 * k + j) * 4;
        for (let u: number = 0; u < 10; u++) {
          const qv: number = 2 * square[qOff + u]!;
          const rowMap: number = u * 4;
          for (let v: number = 0; v < 4; v++) {
            const target: number = QUAD_LIN_TO_MONO[rowMap + v]!;
            equations[eqOff + target] =
              equations[eqOff + target]! + qv * entries[eOff + v]!;
          }
        }
      }
      const eijOff: number = (3 * i + j) * 4;
      for (let u: number = 0; u < 10; u++) {
        const tv: number = trace[u]!;
        const rowMap: number = u * 4;
        for (let v: number = 0; v < 4; v++) {
          const target: number = QUAD_LIN_TO_MONO[rowMap + v]!;
          equations[eqOff + target] =
            equations[eqOff + target]! - tv * entries[eijOff + v]!;
        }
      }
    }
  }

  // Tenth equation: det(E) = 0.
  const minor: Float64Array = new Float64Array(10);
  const detOff: number = 180;
  for (let k: number = 0; k < 3; k++) {
    const a: number = (k + 1) % 3;
    const b: number = (k + 2) % 3;
    minor.fill(0);
    const e1aOff: number = (3 + a) * 4;
    const e2bOff: number = (6 + b) * 4;
    const e1bOff: number = (3 + b) * 4;
    const e2aOff: number = (6 + a) * 4;
    for (let u: number = 0; u < 4; u++) {
      const a1: number = entries[e1aOff + u]!;
      const b1: number = entries[e1bOff + u]!;
      const rowMap: number = u * 4;
      for (let v: number = 0; v < 4; v++) {
        const target: number = LIN_LIN_TO_QUAD[rowMap + v]!;
        minor[target] =
          minor[target]! + a1 * entries[e2bOff +
            v]! - b1 * entries[e2aOff +
            v]!;
      }
    }
    const e0kOff: number = k * 4;
    for (let u: number = 0; u < 10; u++) {
      const mv: number = minor[u]!;
      const rowMap: number = u * 4;
      for (let v: number = 0; v < 4; v++) {
        const target: number = QUAD_LIN_TO_MONO[rowMap + v]!;
        equations[detOff + target] =
          equations[detOff + target]! + mv * entries[e0kOff + v]!;
      }
    }
  }
  return equations;
}

/** Newton steps on all equations while they lower the residual (bounded iterations). */
function polish(
  equations: Float64Array,
  start: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple | null {
  const vals: Float64Array = new Float64Array(20);
  const dxVals: Float64Array = new Float64Array(20);
  const dyVals: Float64Array = new Float64Array(20);
  const dzVals: Float64Array = new Float64Array(20);
  let left: Float64Array = new Float64Array(10);
  let after: Float64Array = new Float64Array(10);

  function evaluateInto(
    x: number,
    y: number,
    z: number,
    out: Float64Array,
  ): number {
    const x2: number = x * x;
    const y2: number = y * y;
    const z2: number = z * z;
    const xy: number = x * y;
    const xz: number = x * z;
    const yz: number = y * z;
    vals[0] = x2 * x;
    vals[1] = y2 * y;
    vals[2] = x2 * y;
    vals[3] = x * y2;
    vals[4] = x2 * z;
    vals[5] = x2;
    vals[6] = y2 * z;
    vals[7] = y2;
    vals[8] = xy * z;
    vals[9] = xy;
    vals[10] = x * z2;
    vals[11] = xz;
    vals[12] = x;
    vals[13] = y * z2;
    vals[14] = yz;
    vals[15] = y;
    vals[16] = z2 * z;
    vals[17] = z2;
    vals[18] = z;
    vals[19] = 1;
    let sumSq: number = 0;
    for (let r: number = 0; r < 10; r++) {
      const off: number = r * 20;
      let acc: number = 0;
      for (let m: number = 0; m < 20; m++)
        acc += equations[off +
        m]! * vals[m]!;
      out[r] = acc;
      sumSq += acc * acc;
    }
    return Math.sqrt(sumSq);
  }

  let px: number = start[0];
  let py: number = start[1];
  let pz: number = start[2];
  let size: number = evaluateInto(px, py, pz, left);
  // A start whose cubes overflow fails the acceptance.
  const measured: boolean = size < Infinity;
  if (!measured) return null;

  for (let iter: number = 0; iter < MAX_POLISH_ITERATIONS; iter++) {
    const x2: number = px * px;
    const y2: number = py * py;
    const z2: number = pz * pz;
    const xy: number = px * py;
    const xz: number = px * pz;
    const yz: number = py * pz;
    const twoX: number = 2 * px;
    const twoY: number = 2 * py;
    const twoZ: number = 2 * pz;

    // d/dx of MONOMIALS
    dxVals[0] = 3 * x2;
    dxVals[1] = 0;
    dxVals[2] = twoX * py;
    dxVals[3] = y2;
    dxVals[4] = twoX * pz;
    dxVals[5] = twoX;
    dxVals[6] = 0;
    dxVals[7] = 0;
    dxVals[8] = yz;
    dxVals[9] = py;
    dxVals[10] = z2;
    dxVals[11] = pz;
    dxVals[12] = 1;
    dxVals[13] = 0;
    dxVals[14] = 0;
    dxVals[15] = 0;
    dxVals[16] = 0;
    dxVals[17] = 0;
    dxVals[18] = 0;
    dxVals[19] = 0;

    // d/dy of MONOMIALS
    dyVals[0] = 0;
    dyVals[1] = 3 * y2;
    dyVals[2] = x2;
    dyVals[3] = px * twoY;
    dyVals[4] = 0;
    dyVals[5] = 0;
    dyVals[6] = twoY * pz;
    dyVals[7] = twoY;
    dyVals[8] = xz;
    dyVals[9] = px;
    dyVals[10] = 0;
    dyVals[11] = 0;
    dyVals[12] = 0;
    dyVals[13] = z2;
    dyVals[14] = pz;
    dyVals[15] = 1;
    dyVals[16] = 0;
    dyVals[17] = 0;
    dyVals[18] = 0;
    dyVals[19] = 0;

    // d/dz of MONOMIALS
    dzVals[0] = 0;
    dzVals[1] = 0;
    dzVals[2] = 0;
    dzVals[3] = 0;
    dzVals[4] = x2;
    dzVals[5] = 0;
    dzVals[6] = y2;
    dzVals[7] = 0;
    dzVals[8] = xy;
    dzVals[9] = 0;
    dzVals[10] = px * twoZ;
    dzVals[11] = px;
    dzVals[12] = 0;
    dzVals[13] = py * twoZ;
    dzVals[14] = py;
    dzVals[15] = 0;
    dzVals[16] = 3 * z2;
    dzVals[17] = twoZ;
    dzVals[18] = 1;
    dzVals[19] = 0;

    let n00: number = 0;
    let n01: number = 0;
    let n02: number = 0;
    let n11: number = 0;
    let n12: number = 0;
    let n22: number = 0;
    let r0: number = 0;
    let r1: number = 0;
    let r2: number = 0;
    for (let row: number = 0; row < 10; row++) {
      const off: number = row * 20;
      let a0: number = 0;
      let a1: number = 0;
      let a2: number = 0;
      for (let m: number = 0; m < 20; m++) {
        const eq: number = equations[off + m]!;
        a0 += eq * dxVals[m]!;
        a1 += eq * dyVals[m]!;
        a2 += eq * dzVals[m]!;
      }
      n00 += a0 * a0;
      n01 += a0 * a1;
      n02 += a0 * a2;
      n11 += a1 * a1;
      n12 += a1 * a2;
      n22 += a2 * a2;
      const lv: number = left[row]!;
      r0 += a0 * lv;
      r1 += a1 * lv;
      r2 += a2 * lv;
    }

    // Cofactors of symmetric 3x3 normal matrix N.
    const c00: number = n11 * n22 - n12 * n12;
    const c01: number = n02 * n12 - n01 * n22;
    const c02: number = n01 * n12 - n02 * n11;
    const c11: number = n00 * n22 - n02 * n02;
    const c12: number = n01 * n02 - n00 * n12;
    const c22: number = n00 * n11 - n01 * n01;
    const determinant: number = n00 * c00 + n01 * c01 + n02 * c02;
    if (determinant === 0) break;

    const nx: number = px - (c00 * r0 + c01 * r1 + c02 * r2) / determinant;
    const ny: number = py - (c01 * r0 + c11 * r1 + c12 * r2) / determinant;
    const nz: number = pz - (c02 * r0 + c12 * r1 + c22 * r2) / determinant;
    const length: number = evaluateInto(nx, ny, nz, after);
    if (length < size) {
      px = nx;
      py = ny;
      pz = nz;
      const tmp: Float64Array = left;
      left = after;
      after = tmp;
      size = length;
    } else break;
  }
  // The entries of the matrix have the size of the point, and the equations are
  // cubic in them. A double root keeps the square root of the rounding.
  const normSq: number = px * px + py * py + pz * pz;
  return size <=
      Math.sqrt(Number.EPSILON) * AutoMovieGeometryMath.pow(1 + normSq, 1.5)
    ? [px, py, pz]
    : null;
}

/**
 * In-place Gauss-Jordan elimination of the first ten columns on a flat 10x20
 * `Float64Array`; returns `null` when any column has no pivot.
 *
 * A pivot at rounding is kept so well-behaved roots in the same chart survive,
 * while `conditioned` becomes `false` whenever any pivot falls below `1e-6` of
 * the overall matrix scale so the caller covers the remaining projective charts.
 */
function reduceRows(
  rows: Float64Array,
): { readonly rows: Float64Array; readonly conditioned: boolean } | null {
  let maxScale: number = 0;
  for (let i: number = 0; i < 10; i++) {
    const off: number = i * 20;
    for (let k: number = 0; k < 10; k++) {
      const mag: number = Math.abs(rows[off + k]!);
      if (mag > maxScale) maxScale = mag;
    }
  }
  let conditioned: boolean = true;
  for (let k: number = 0; k < 10; k++) {
    let pivot: number = k;
    let pivotMag: number = Math.abs(rows[k * 20 + k]!);
    for (let i: number = k + 1; i < 10; i++) {
      const mag: number = Math.abs(rows[i * 20 + k]!);
      if (mag > pivotMag) {
        pivotMag = mag;
        pivot = i;
      }
    }
    const kOff: number = k * 20;
    if (pivot !== k) {
      const pOff: number = pivot * 20;
      for (let j: number = k; j < 20; j++) {
        const tmp: number = rows[kOff + j]!;
        rows[kOff + j] = rows[pOff + j]!;
        rows[pOff + j] = tmp;
      }
    }
    const lead: number = rows[kOff + k]!;
    if (lead === 0) return null;
    if (Math.abs(lead) < 1e-6 * maxScale) conditioned = false;
    const invLead: number = 1 / lead;
    rows[kOff + k] = 1;
    for (let j: number = k + 1; j < 20; j++)
      rows[kOff + j] = rows[kOff + j]! * invLead;
    for (let i: number = 0; i < 10; i++) {
      if (i === k) continue;
      const iOff: number = i * 20;
      const factor: number = rows[iOff + k]!;
      if (factor === 0) continue;
      rows[iOff + k] = 0;
      for (let j: number = k + 1; j < 20; j++)
        rows[iOff + j] = rows[iOff + j]! - factor * rows[kOff + j]!;
    }
  }
  // A row that overflowed during the elimination fails the acceptance.
  return rows.every((value: number): boolean => Math.abs(value) < Infinity)
    ? { rows, conditioned }
    : null;
}

/**
 * Real roots of a polynomial with finite coefficients in increasing power, not
 * all of them zero.
 */
function findRealRoots(powers: readonly number[]): number[] {
  const { rootsViewPolynomial } = AutoMovieGeometryExactPolynomialsOperations;
  const largest: number = Math.max(...powers.map(Math.abs));
  const scaled: number[] = powers.map(
    (value: number): number => value / largest,
  );
  const mirrored: number[] = scaled.map(
    (value: number, i: number): number => (i % 2 === 0 ? value : -value),
  );
  // rootsViewPolynomial searches open (0, 1); test the 0 and ±1 chart seams once.
  const sumAbs: number = scaled.reduce(
    (sum: number, value: number): number => sum + Math.abs(value),
    0,
  );
  const seamTolerance: number =
    Math.max(64, 2 * scaled.length) * Number.EPSILON * sumAbs;
  const seams: number[] = [];
  if (Math.abs(scaled[0]!) <= seamTolerance) seams.push(0);
  if (
    Math.abs(
      scaled.reduce((sum: number, value: number): number => sum + value, 0),
    ) <= seamTolerance
  )
    seams.push(1);
  if (
    Math.abs(
      mirrored.reduce((sum: number, value: number): number => sum + value, 0),
    ) <= seamTolerance
  )
    seams.push(-1);
  // Roots beyond one are the reciprocals of the reversed polynomial's roots.
  return [
    ...seams,
    ...[scaled, mirrored].flatMap((side: number[], sign: number): number[] =>
      [
        ...rootsViewPolynomial(side),
        ...rootsViewPolynomial(side.slice().reverse())
          .filter((root: number): boolean => root > 0)
          .map((root: number): number => 1 / root),
      ].map((root: number): number => (sign === 0 ? root : -root)),
    ),
  ];
}

function multiplyPowers(a: readonly number[], b: readonly number[]): number[] {
  const product: number[] = new Array<number>(a.length + b.length - 1).fill(0);
  for (let i: number = 0; i < a.length; i++) {
    const x: number = a[i]!;
    for (let j: number = 0; j < b.length; j++)
      product[i + j] = product[i + j]! + x * b[j]!;
  }
  return product;
}

function addPowers(
  parts: readonly (readonly [readonly number[], number])[],
): number[] {
  let maxLen: number = 0;
  for (const [values] of parts)
    if (values.length > maxLen) maxLen = values.length;
  const sum: number[] = new Array<number>(maxLen).fill(0);
  for (const [values, factor] of parts)
    for (let i: number = 0; i < values.length; i++)
      sum[i] = sum[i]! + factor * values[i]!;
  return sum;
}

function minorPowers(
  a: readonly number[],
  d: readonly number[],
  b: readonly number[],
  c: readonly number[],
): number[] {
  return addPowers([
    [multiplyPowers(a, d), 1],
    [multiplyPowers(b, c), -1],
  ]);
}

/** Explicit iteration budget for Newton root polishing. */
const MAX_POLISH_ITERATIONS: number = 32;

const LINEAR: readonly (readonly [number, number, number])[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0, 0, 0],
];

/** Every product of two linear terms once. */
const QUADRATIC: readonly (readonly [number, number, number])[] = [
  [2, 0, 0],
  [1, 1, 0],
  [1, 0, 1],
  [1, 0, 0],
  [0, 2, 0],
  [0, 1, 1],
  [0, 1, 0],
  [0, 0, 2],
  [0, 0, 1],
  [0, 0, 0],
];

/** The ten monomials to eliminate, then those with at most one of x and y. */
const MONOMIALS: readonly (readonly [number, number, number])[] = [
  [3, 0, 0],
  [0, 3, 0],
  [2, 1, 0],
  [1, 2, 0],
  [2, 0, 1],
  [2, 0, 0],
  [0, 2, 1],
  [0, 2, 0],
  [1, 1, 1],
  [1, 1, 0],
  [1, 0, 2],
  [1, 0, 1],
  [1, 0, 0],
  [0, 1, 2],
  [0, 1, 1],
  [0, 1, 0],
  [0, 0, 3],
  [0, 0, 2],
  [0, 0, 1],
  [0, 0, 0],
];

function buildProductMap(
  left: readonly (readonly [number, number, number])[],
  right: readonly (readonly [number, number, number])[],
  target: readonly (readonly [number, number, number])[],
): Int8Array {
  const map: Int8Array = new Int8Array(left.length * right.length);
  for (let i: number = 0; i < left.length; i++) {
    const u: readonly [number, number, number] = left[i]!;
    for (let j: number = 0; j < right.length; j++) {
      const v: readonly [number, number, number] = right[j]!;
      const p0: number = u[0] + v[0];
      const p1: number = u[1] + v[1];
      const p2: number = u[2] + v[2];
      map[i * right.length + j] = target.findIndex(
        (w: readonly [number, number, number]): boolean =>
          w[0] === p0 && w[1] === p1 && w[2] === p2,
      );
    }
  }
  return map;
}

const LIN_LIN_TO_QUAD: Int8Array = buildProductMap(LINEAR, LINEAR, QUADRATIC);
const QUAD_LIN_TO_MONO: Int8Array = buildProductMap(
  QUADRATIC,
  LINEAR,
  MONOMIALS,
);
