import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryBernsteinSubdivision64,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieRegisteredPlanarCurvePiecePolynomial,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { decomposeRecoveryMatrix } from "../least-squares/decomposeRecoveryMatrix";
import type { IRecoveryCurveSpan } from "./IRecoveryCurveSpan";
import type { IRecoveryTangentEnd } from "./IRecoveryTangentEnd";

/**
 * Fit one Bernstein piece to source polynomials with fixed ends and forward
 * tangent directions.
 *
 * The squared distance at equal parameters is minimized over the whole interval,
 * not at chosen samples: on each source interval the difference is a polynomial,
 * and the Cholesky factor of the Bernstein Gram matrix turns the integral of its
 * square into a sum of squares of its coefficients.
 *
 * @reference [Graphics Gems](https://github.com/erich666/GraphicsGems): the fit of two
 * handles along fixed tangents
 * @reference [LAPACK](https://github.com/Reference-LAPACK/lapack): the number of sweeps
 * @param ends The source position and unit tangent at the start and at the end.
 * @returns The piece, or null when the interval does not determine it or a
 *   tangent would run backwards.
 * @see https://doi.org/10.1016/j.cagd.2012.03.001
 */
export function fitRecoveryTangentPiece(
  spans: readonly IRecoveryCurveSpan[],
  degree: number,
  ends: readonly [IRecoveryTangentEnd, IRecoveryTangentEnd],
): IAutoMovieRegisteredPlanarCurvePiecePolynomial | null {
  const a: number = spans[0]!.start,
    b: number = spans.at(-1)!.end;
  const [{ point: p, tangent: u }, { point: q, tangent: v }] = ends;
  const width: number = 2 + 2 * (degree - 3);
  const rows: number[][] = [];
  const values: number[] = [];
  const units: number[][] = Array.from(
    { length: degree + 1 },
    (_: unknown, k: number): number[] =>
      Array.from(
        { length: degree + 1 },
        (_: unknown, i: number): number => (i === k ? 1 : 0),
      ),
  );
  // The spans of one curve share a degree, so the rows are read once.
  let single: readonly number[] = [],
    double: readonly number[] = [];
  for (const span of spans) {
    const common: number = Math.max(degree, span.x.length - 1);
    if (single.length !== common + 1) {
      single = readRecoveryBinomials(common);
      double = readRecoveryBinomials(2 * common);
    }
    const factor: number[][] = factorRecoveryBernsteinGram(
      single,
      double,
      (span.end - span.start) / (b - a),
    );
    const basis: number[][] = units.map((unit: number[]): number[] =>
      AutoMovieGeometryBernsteinAlgebra64.elevateScalar(
        AutoMovieGeometryBernsteinSubdivision64.restrictS(
          unit,
          (span.start - a) / (b - a),
          (span.end - a) / (b - a),
        ),
        common,
      ),
    );
    const source: [number[], number[]] = [
      AutoMovieGeometryBernsteinAlgebra64.elevateScalar(span.x, common),
      AutoMovieGeometryBernsteinAlgebra64.elevateScalar(span.y, common),
    ];
    for (const axis of [0, 1] as const)
      for (let r: number = 0; r <= common; r++) {
        const row: number[] = new Array<number>(width).fill(0);
        let value: number = 0;
        for (let i: number = r; i <= common; i++) {
          const f: number = factor[i]![r]!;
          row[0] = row[0]! + f * basis[1]![i]! * u[axis];
          row[1] = row[1]! - f * basis[degree - 1]![i]! * v[axis];
          for (let j: number = 2; j <= degree - 2; j++)
            row[2 * j - 2 + axis] = row[2 * j - 2 + axis]! + f * basis[j]![i]!;
          value +=
            f *
            (source[axis][i]! -
              p[axis] -
              (basis[degree -
              1]![i]! +
              basis[degree]![i]!) * (q[axis] -
              p[axis]));
        }
        rows.push(row);
        values.push(value);
      }
  }
  let decomposition: IAutoMovieSingularDecomposition;
  try {
    // The sweeps of LAPACK's Jacobi decomposition, dgesvj.
    decomposition = decomposeRecoveryMatrix(rows, 30);
  } catch {
    return null;
  }
  if (decomposition.numericalRank !== width) return null;
  const solution: number[] = new Array<number>(width).fill(0);
  for (let k: number = 0; k < width; k++) {
    const left: readonly number[] = decomposition.leftColumns[k]!,
      right: readonly number[] = decomposition.rightColumns[k]!;
    const share: number =
      left.reduce((sum: number, value: number, i: number): number => sum + value * values[i]!, 0) /
      decomposition.singularValues[k]!;
    for (let j: number = 0; j < width; j++)
      solution[j] = solution[j]! + share * right[j]!;
  }
  // Detects overflow of this code's own arithmetic.
  if (
    solution.some((value: number): boolean => AutoMovieGeometryMath.overflowsBinary64(value))
  )
    return null;
  if (solution[0]! <= 0 || solution[1]! <= 0) return null;
  const controls: Readonly<AutoMovieVector2Tuple>[] = [
    p,
    [p[0] + solution[0]! * u[0], p[1] + solution[0]! * u[1]],
  ];
  for (let j: number = 2; j <= degree - 2; j++)
    controls.push([p[0] + solution[2 * j - 2]!, p[1] + solution[2 * j - 1]!]);
  controls.push([q[0] - solution[1]! * v[0], q[1] - solution[1]! * v[1]], q);
  return {
    kind: "polynomial",
    degree,
    domain: [a, b],
    controls,
    maximumSampleErrorMm: 0,
  };
}

/**
 * The lower factor `L` with `c^T L L^T c` equal to the integral of the square of
 * the polynomial with Bernstein coefficients `c` over an interval of the given
 * width.
 *
 * @param single The binomial row of the degree.
 * @param double The binomial row of twice the degree.
 */
function factorRecoveryBernsteinGram(
  single: readonly number[],
  double: readonly number[],
  width: number,
): number[][] {
  const degree: number = single.length - 1;
  const factor: number[][] = [];
  for (let i: number = 0; i <= degree; i++) {
    const row: number[] = new Array<number>(degree + 1).fill(0);
    for (let j: number = 0; j <= i; j++) {
      let entry: number =
        (width * single[i]! * single[j]!) / double[i + j]! / (2 * degree + 1);
      const other: number[] = i === j ? row : factor[j]!;
      for (let k: number = 0; k < j; k++) entry -= row[k]! * other[k]!;
      row[j] = i === j ? Math.sqrt(entry) : entry / other[j]!;
    }
    factor.push(row);
  }
  return factor;
}

/** The binomial row of one degree, whose two halves mirror each other. */
function readRecoveryBinomials(degree: number): number[] {
  const row: number[] = new Array<number>(degree + 1);
  for (let k: number = 0; 2 * k <= degree; k++) {
    const coefficient: number = AutoMovieGeometryBernsteinAlgebra64.choose(degree, k);
    row[degree - k] = coefficient;
    row[k] = coefficient;
  }
  return row;
}
