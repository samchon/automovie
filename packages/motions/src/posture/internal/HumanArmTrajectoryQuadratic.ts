import { AutoMovieEngineSparseQuadratic } from "@automovie/engine";
import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

/**
 * Prepare one arm linearisation as a sparse quadratic program.
 *
 * A soft interval uses a nonnegative epigraph variable whose linear cost is
 * the current merit penalty. Its least feasible value is the interval violation.
 * Positive penalty changes update those costs, as in Clarabel's vector data
 * updates. Zero penalty omits the epigraph rows. TrajOpt's trust retries change
 * bounds (tesseract-robotics/trajopt 23335de, `trajopt_sco/src/optimizers.cpp`,
 * `BasicTrustRegionSQP::setTrustBoxConstraints`). The shared solver retains
 * its symbolic factorization across those retries (Clarabel.rs b6aa042,
 * `src/qdldl/qdldl.rs`). Its barrier iterations refactor numerically.
 */
export function prepareHumanArmTrajectoryQuadratic(
  model: IAutoMovieMotionHumanQuadraticProgram.IProblem,
): (trust: readonly IInterval[], penalty: number) => Float64Array | undefined {
  let penalized: ReturnType<typeof prepareProgram> | undefined;
  let unpenalized: ReturnType<typeof prepareProgram> | undefined;
  return (
    trust: readonly IInterval[],
    penalty: number,
  ): Float64Array | undefined => {
    const solve: ReturnType<typeof prepareProgram> =
      penalty === 0
        ? (unpenalized ??= prepareProgram(model, false))
        : (penalized ??= prepareProgram(model, true));
    return solve(trust, penalty);
  };
}

/* Bind the sparse structure for a model with or without paid violations. */
function prepareProgram(
  model: IAutoMovieMotionHumanQuadraticProgram.IProblem,
  soft: boolean,
): (trust: readonly IInterval[], penalty: number) => Float64Array | undefined {
  const linear: number[] = Array.from(model.q);
  const lower: number[] = [];
  const upper: number[] = [];
  const columns: IEntry[][] = linear.map((): IEntry[] => []);

  function add(
    terms: Iterable<readonly [number, number]>,
    l: number,
    u: number,
  ): void {
    const row: number = lower.length;
    lower.push(l);
    upper.push(u);
    for (const [column, value] of terms)
      if (value !== 0) columns[column]!.push({ row, value });
  }

  for (const { index, coef, l, u, weight } of model.rows) {
    if ((!soft && weight !== undefined) || (l === -Infinity && u === Infinity))
      continue;
    const terms: Map<number, number> = new Map();
    index.forEach((column: number, i: number): void => {
      const value: number = (terms.get(column) ?? 0) + coef[i]!;
      if (value === 0) terms.delete(column);
      else terms.set(column, value);
    });
    if (weight === undefined) add(terms, l, u);
    else if (terms.size !== 0) {
      const slack: number = linear.length;
      linear.push(0);
      columns.push([]);
      if (l !== -Infinity) {
        terms.set(slack, 1);
        add(terms, l, Infinity);
      }
      if (u !== Infinity) {
        terms.set(slack, -1);
        add(terms, -Infinity, u);
      }
      add([[slack, 1]], 0, Infinity);
    }
  }
  const trustStart: number = lower.length;
  for (let i: number = 0; i < model.n; ++i) add([[i, 1]], 0, 0);

  const curvature: IEntry[][] = columns.map((): IEntry[] => []);
  for (let row: number = 0; row < model.n; ++row) {
    const band: Float64Array = model.p[row]!;
    for (
      let off: number = 0;
      off < band.length && row + off < model.n;
      ++off
    )
      if (band[off] !== 0)
        curvature[row + off]!.push({ row, value: band[off]! });
  }

  const constraints: AutoMovieEngineSparseQuadratic.IMatrix = csc(
    lower.length,
    columns,
  );
  const hessian: AutoMovieEngineSparseQuadratic.IMatrix = csc(
    linear.length,
    curvature,
  );
  const prepared: AutoMovieEngineSparseQuadratic.IPrepared =
    AutoMovieEngineSparseQuadratic.prepare({ hessian, constraints });
  let appliedPenalty: number | undefined;
  return (
    trust: readonly IInterval[],
    penalty: number,
  ): Float64Array | undefined => {
    if (appliedPenalty !== penalty) {
      linear.fill(penalty, model.n);
      appliedPenalty = penalty;
    }
    for (let i: number = 0; i < model.n; ++i) {
      lower[trustStart + i] = trust[i]!.l;
      upper[trustStart + i] = trust[i]!.u;
    }
    const result: ReturnType<typeof prepared.solve> = prepared.solve({
      hessian,
      constraints,
      linear,
      lower,
      upper,
    });
    if (!result.success) return undefined;
    const step: Float64Array = new Float64Array(model.n);
    for (let i: number = 0; i < model.n; ++i) step[i] = result.x[i]!;
    return step;
  };
}

/** Compress entries already in row order within their columns. */
function csc(
  rows: number,
  columns: readonly (readonly IEntry[])[],
): AutoMovieEngineSparseQuadratic.IMatrix {
  const start: number[] = [0];
  const index: number[] = [];
  const value: number[] = [];
  for (const entries of columns) {
    for (const entry of entries) {
      index.push(entry.row);
      value.push(entry.value);
    }
    start.push(index.length);
  }
  return { rows, columns: columns.length, start, index, value };
}

/** One coefficient in a column. */
interface IEntry {
  row: number;
  value: number;
}

/** The mutable bounds of one trust row. */
type IInterval = Pick<IAutoMovieMotionHumanQuadraticProgram.IRow, "l" | "u">;
