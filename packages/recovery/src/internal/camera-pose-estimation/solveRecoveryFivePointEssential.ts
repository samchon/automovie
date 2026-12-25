import {
  AutoMovieGeometryConstruction,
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
  const equations: number[][] = createEssentialEquations(basis);
  const reduced = reduceRows(
    equations.map((row: number[]): number[] => row.slice()),
  );
  if (reduced === null) return false;
  // The rows of x²z and x², of y²z and y², and of xyz and xy differ by a factor
  // z in their leading terms, which subtraction removes.
  const pairs: number[][][] = [4, 6, 8].map((at: number): number[][] => {
    const upper: number[] = reduced.rows[at]!.slice(10),
      lower: number[] = reduced.rows[at + 1]!.slice(10);
    return [
      [upper[2]!, upper[1]! - lower[2]!, upper[0]! - lower[1]!, -lower[0]!],
      [upper[5]!, upper[4]! - lower[5]!, upper[3]! - lower[4]!, -lower[3]!],
      [upper[9]!, upper[8]! - lower[9]!, upper[7]! - lower[8]!, upper[6]! - lower[7]!, -lower[6]!],
    ];
  });
  const [p, q, r]: number[][][] = pairs;
  const determinant: number[] = addPowers([
    [multiplyPowers(p![0]!, minorPowers(q![1]!, r![2]!, q![2]!, r![1]!)), 1],
    [multiplyPowers(p![1]!, minorPowers(q![0]!, r![2]!, q![2]!, r![0]!)), -1],
    [multiplyPowers(p![2]!, minorPowers(q![0]!, r![1]!, q![1]!, r![0]!)), 1],
  ]);
  const largest: number = Math.max(...determinant.map(Math.abs));
  if (!(largest > 0 && largest < Infinity)) return false;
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
    const norm: number = Math.hypot(...matrix);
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

/** The ten cubic equations over the monomials of `MONOMIALS`. */
function createEssentialEquations(
  basis: readonly (readonly number[])[],
): number[][] {
  const entry = (row: number, column: number): number[] => basis.map(
    (matrix: readonly number[]): number => matrix[3 * row + column]!,
  );
  const square: number[][] = [];
  for (let i: number = 0; i < 3; i++)
    for (let j: number = 0; j < 3; j++)
      square.push(
        addPowers([0, 1, 2].map((k: number): [number[], number] => [multiplyTerms(LINEAR, LINEAR, QUADRATIC, entry(i, k), entry(j, k)), 1])),
      );
  const trace: number[] = addPowers([
    [square[0]!, 1],
    [square[4]!, 1],
    [square[8]!, 1],
  ]);
  const equations: number[][] = [];
  for (let i: number = 0; i < 3; i++)
    for (let j: number = 0; j < 3; j++)
      equations.push(
        addPowers([
          ...[0, 1, 2].map((k: number): [number[], number] => [multiplyTerms(QUADRATIC, LINEAR, MONOMIALS, square[3 * i + k]!, entry(k, j)), 2]),
          [multiplyTerms(QUADRATIC, LINEAR, MONOMIALS, trace, entry(i, j)), -1],
        ]),
      );
  equations.push(
    addPowers(
      [0, 1, 2].map((k: number): [number[], number] => {
        const a: number = (k + 1) % 3,
          b: number = (k + 2) % 3;
        const minor: number[] = addPowers([
          [multiplyTerms(LINEAR, LINEAR, QUADRATIC, entry(1, a), entry(2, b)), 1],
          [multiplyTerms(LINEAR, LINEAR, QUADRATIC, entry(1, b), entry(2, a)), -1],
        ]);
        return [multiplyTerms(QUADRATIC, LINEAR, MONOMIALS, minor, entry(0, k)), 1];
      }),
    ),
  );
  return equations;
}

/** Newton steps on all equations while they lower the residual. */
function polish(
  equations: readonly (readonly number[])[],
  start: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple | null {
  const { cross, dot } = AutoMovieGeometrySolidVector;
  let point: AutoMovieVector3Tuple = start,
    left: number[] = evaluate(point),
    size: number = Math.hypot(...left);
  function evaluate(at: AutoMovieVector3Tuple): number[] {
    const values: number[] = MONOMIALS.map(
      ([i, j, k]: readonly [number, number, number]): number => at[0] ** i * at[1] ** j * at[2] ** k,
    );
    return equations.map((row: readonly number[]): number =>
      row.reduce(
        (sum: number, value: number, m: number): number => sum + value * values[m]!,
        0,
      ),
    );
  }
  if (!(size < Infinity)) return null;
  for (;;) {
    const slopes: number[][] = [0, 1, 2].map((axis: number): number[] =>
      MONOMIALS.map((powers: readonly [number, number, number]): number => {
        if (powers[axis] === 0) return 0;
        return powers.reduce(
          (product: number, power: number, k: number): number => product * point[k]! ** (k === axis ? power - 1 : power),
          powers[axis]!,
        );
      }),
    );
    const jacobian: number[][] = slopes.map((slope: number[]): number[] =>
      equations.map((row: readonly number[]): number =>
        row.reduce(
          (sum: number, value: number, m: number): number => sum + value * slope[m]!,
          0,
        ),
      ),
    );
    const normal: AutoMovieVector3Tuple[] = jacobian.map(
      (a: number[]): AutoMovieVector3Tuple => jacobian.map((
        b: number[],
      ): number => a.reduce((
        sum: number,
        value: number,
        i: number,
      ): number => sum + value * b[i]!, 0)) as AutoMovieVector3Tuple,
    );
    const right: number[] = jacobian.map((a: number[]): number =>
      a.reduce(
        (sum: number, value: number, i: number): number => sum + value * left[i]!,
        0,
      ),
    );
    const columns: AutoMovieVector3Tuple[] = [
      cross(normal[1]!, normal[2]!),
      cross(normal[2]!, normal[0]!),
      cross(normal[0]!, normal[1]!),
    ];
    const determinant: number = dot(normal[0]!, columns[0]!);
    if (determinant === 0) break;
    const next: AutoMovieVector3Tuple = point.map(
      (value: number, k: number): number => value - (columns[0]![k]! * right[0]! + columns[1]![k]! * right[1]! + columns[2]![k]! * right[2]!) / determinant,
    ) as AutoMovieVector3Tuple;
    const after: number[] = evaluate(next);
    const length: number = Math.hypot(...after);
    if (!(length < size)) break;
    point = next;
    left = after;
    size = length;
  }
  // The entries of the matrix have the size of the point, and the equations are
  // cubic in them. A double root keeps the square root of the rounding.
  return size <= Math.sqrt(Number.EPSILON) * (1 + dot(point, point)) ** 1.5
    ? point
    : null;
}

/**
 * Gauss-Jordan elimination of the first ten columns; null when one has no pivot.
 *
 * A pivot at rounding is kept so well-behaved roots in the same chart survive,
 * while `conditioned` becomes `false` whenever any pivot falls below `1e-6` of
 * its original column scale so the caller covers the remaining projective charts.
 */
function reduceRows(
  rows: number[][],
): { readonly rows: number[][]; readonly conditioned: boolean } | null {
  const columnScales: number[] = new Array<number>(10).fill(0);
  for (let k: number = 0; k < 10; k++) {
    let scale: number = 0;
    for (let i: number = 0; i < 10; i++)
      scale = Math.max(scale, Math.abs(rows[i]![k]!));
    columnScales[k] = scale;
  }
  let conditioned: boolean = true;
  for (let k: number = 0; k < 10; k++) {
    let pivot: number = k;
    for (let i: number = k + 1; i < 10; i++)
      if (Math.abs(rows[i]![k]!) > Math.abs(rows[pivot]![k]!)) pivot = i;
    [rows[k], rows[pivot]] = [rows[pivot]!, rows[k]!];
    const lead: number = rows[k]![k]!;
    if (lead === 0) return null;
    if (Math.abs(lead) < 1e-6 * columnScales[k]!) conditioned = false;
    rows[k] = rows[k]!.map((value: number): number => value / lead);
    rows.forEach((row: number[], i: number): void => {
      if (i === k) return;
      const factor: number = row[k]!;
      for (let j: number = k; j < 20; j++)
        row[j] = row[j]! - factor * rows[k]![j]!;
    });
  }
  return rows.every((row: number[]): boolean =>
    row.every((value: number): boolean => Math.abs(value) < Infinity),
  )
    ? { rows, conditioned }
    : null;
}

/** Real roots of a polynomial with coefficients in increasing power. */
function findRealRoots(powers: readonly number[]): number[] {
  const { rootsViewPolynomial } = AutoMovieGeometryConstruction;
  const largest: number = Math.max(...powers.map(Math.abs));
  if (!(largest > 0 && largest < Infinity)) return [];
  const scaled: number[] = powers.map(
    (value: number): number => value / largest,
  );
  const mirrored: number[] = scaled.map(
    (value: number, i: number): number => (i % 2 === 0 ? value : -value),
  );
  // Roots beyond one are the reciprocals of the reversed polynomial's roots.
  return [scaled, mirrored].flatMap((side: number[], sign: number): number[] =>
    [
      ...rootsViewPolynomial(side),
      ...rootsViewPolynomial(side.slice().reverse())
        .filter((root: number): boolean => root > 0)
        .map((root: number): number => 1 / root),
    ].map((root: number): number => (sign === 0 ? root : -root)),
  );
}

/** The product of two polynomials given over lists of monomials. */
function multiplyTerms(
  left: readonly (readonly [number, number, number])[],
  right: readonly (readonly [number, number, number])[],
  target: readonly (readonly [number, number, number])[],
  a: readonly number[],
  b: readonly number[],
): number[] {
  const product: number[] = new Array<number>(target.length).fill(0);
  left.forEach((u: readonly [number, number, number], i: number): void =>
    right.forEach((v: readonly [number, number, number], j: number): void => {
      const at: number = target.findIndex(
        (w: readonly [number, number, number]): boolean =>
          w.every(
            (power: number, k: number): boolean => power === u[k]! + v[k]!,
          ),
      );
      product[at] = product[at]! + a[i]! * b[j]!;
    }),
  );
  return product;
}

function multiplyPowers(a: readonly number[], b: readonly number[]): number[] {
  const product: number[] = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((x: number, i: number): void =>
    b.forEach((y: number, j: number): void => {
      product[i + j] = product[i + j]! + x * y;
    }),
  );
  return product;
}

function addPowers(
  parts: readonly (readonly [readonly number[], number])[],
): number[] {
  const sum: number[] = new Array<number>(Math.max(...parts.map((
    [values],
  ): number => values.length))).fill(
    0,
  );
  for (const [values, factor] of parts)
    values.forEach((value: number, i: number): void => {
      sum[i] = sum[i]! + factor * value;
    });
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
