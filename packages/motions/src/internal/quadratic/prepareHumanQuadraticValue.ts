import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/**
 * Evaluate the existing quadratic and exact soft-interval l1 objective.
 * Omitting x means the exact zero vector of an already admitted problem:
 * every curvature/linear term and ordered row product then adds only signed
 * zero to positive zero, leaving the same positive-zero sums. This origin entry
 * does not itself admit or certify any problem data.
 * Parameter problem: Compatible admitted curvature, q and row coefficients
 * with valid, possibly unbounded ordered intervals.
 * Parameter curvatureBand: Actual upper curvature bandwidth, independent of row
 * coupling; a narrower value requires exact zero entries outside it, as the
 * fit's private diagonal producer guarantees.
 * Returns: The reader of the objective in the original cost units, with the
 * original overflow behavior, from the current finite variable values, or the
 * exact origin when absent, and an optional synchronous read-only consumer of
 * each soft row's actual interval excess, in row order; it must not mutate the
 * problem or x. A common soft-row weight can also be supplied at evaluation.
 */
export function prepareHumanQuadraticValue(
  problem: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  curvatureBand: number = problem.band,
): (
  x?: Float64Array,
  observe?: (
    row: IAutoMovieMotionHumanQuadraticProgram.IRow,
    miss: number,
  ) => void,
  weightOverride?: number,
) => number {
  const variables: readonly IVariable[] = Array.from(
    { length: problem.n },
    (_: unknown, i: number): IVariable => {
      const row: Float64Array = problem.p[i]!;
      const coupled: IEntry[] = [];
      const end: number = Math.min(curvatureBand, problem.n - 1 - i);
      for (let j: number = 1; j <= end; ++j) {
        const coefficient: number = row[j]!;
        if (coefficient !== 0) coupled.push({ index: i + j, coefficient });
      }
      return { q: problem.q[i]!, half: 0.5 * row[0]!, coupled };
    },
  );
  const soft: readonly ISoft[] = problem.rows.flatMap(
    (row: IAutoMovieMotionHumanQuadraticProgram.IRow): ISoft[] => {
      if (row.weight === undefined) return [];
      const entries: IEntry[] = [];
      for (let a: number = 0; a < row.index.length; ++a) {
        const coefficient: number = row.coef[a]!;
        if (coefficient !== 0)
          entries.push({ index: row.index[a]!, coefficient });
      }
      return [{ row, weight: row.weight, entries }];
    },
  );
  return (
    x?: Float64Array,
    observe?: (
      row: IAutoMovieMotionHumanQuadraticProgram.IRow,
      miss: number,
    ) => void,
    weightOverride?: number,
  ): number => {
    let v: number = 0;
    if (x !== undefined)
      for (const [i, { q, half, coupled }] of variables.entries()) {
        const xi: number = x[i]!;
        v += q * xi;
        v += half * xi * xi;
        for (const { index, coefficient } of coupled)
          v += coefficient * xi * x[index]!;
      }
    for (const { row, weight, entries } of soft) {
      let s: number = 0;
      if (x !== undefined)
        for (const { index, coefficient } of entries)
          s += coefficient * x[index]!;
      const miss: number = Math.max(0, row.l - s, s - row.u);
      v += (weightOverride ?? weight) * miss;
      observe?.(row, miss);
    }
    return v;
  };
}

/**
 * A variable's linear, diagonal and coupled terms.
 */
interface IVariable {
  q: number;
  half: number;
  coupled: readonly IEntry[];
}

/**
 * A nonzero coefficient and its variable.
 */
interface IEntry {
  index: number;
  coefficient: number;
}

/**
 * A soft row and its nonzero coefficients.
 */
interface ISoft {
  row: IAutoMovieMotionHumanQuadraticProgram.IRow;
  weight: number;
  entries: readonly IEntry[];
}
