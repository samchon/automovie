import type {
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMovieMotionHumanSequentialConvex,
} from "@automovie/interface";

import { prepareHumanQuadraticInteriorBox } from "../quadratic/prepareHumanQuadraticInteriorBox";
import { prepareHumanQuadraticValue } from "../quadratic/prepareHumanQuadraticValue";
import { HUMAN_SEQUENTIAL_CONVEX_EPSILON } from "./HUMAN_SEQUENTIAL_CONVEX_EPSILON";
import type { IHumanSequentialConvexConstraint } from "./IHumanSequentialConvexConstraint";
import type { IHumanSequentialConvexCost } from "./IHumanSequentialConvexCost";
import type { IHumanSequentialConvexDerivatives } from "./IHumanSequentialConvexDerivatives";
import type { IHumanSequentialConvexFunctions } from "./IHumanSequentialConvexFunctions";

/**
 * A problem stated as functions of a vector, convexified as trajopt's sco
 * convexifies one (github.com/joschu/trajopt at commit
 * 8da5bb00b690647318a12fa4f5dd7e6c8a0f501c, BSD-2-Clause, Copyright (c) 2013,
 * John Schulman): a cost by `CostFromFunc::convex` (src/sco/modeling_utils.cpp
 * lines 45-95), its gradient and diagonal Hessian by central differences or its
 * full Hessian by forward differences of the forward-difference gradient
 * (`calcGradAndDiagHess`, `calcGradHess`, src/sco/num_diff.cpp), the Hessian
 * symmetrised and kept on its non-negative eigenvalues; a constraint by
 * `ConstraintFromFunc::convex` (modeling_utils.cpp lines 152-166), linearised
 * by its forward-difference Jacobian (`calcForwardNumJac`) and priced at the
 * merit coefficient as `cntsToCosts` prices it (an equality's absolute value,
 * an inequality's hinge); the variables' bounds clamp the start
 * (`OptProb::getClosestFeasiblePoint`) and bound each step with the trust box
 * (`setTrustBoxConstraints`). Each convex model is solved by the interior-point
 * method (`prepareHumanQuadraticInterior`); a model it cannot solve is a failed
 * step. The result is a problem for `prepareHumanSequentialConvexMinimise`.
 *
 * The problem the loop solves.
 * Parameter functions: The costs, the constraints and the bounds.
 * Returns: The problem.
 */
export function createHumanSequentialConvexProblem(
  functions: IHumanSequentialConvexFunctions,
): IAutoMovieMotionHumanSequentialConvex.IProblem<
  readonly number[],
  IAutoMovieMotionHumanSequentialConvex.IEvaluation
> {
  return {
    closest: (x: readonly number[]): readonly number[] =>
      x.map((v: number, i: number): number =>
        Math.min(functions.high[i]!, Math.max(functions.low[i]!, v)),
      ),
    evaluate: prepareEvaluation(functions),
    convexify: prepareModel(functions),
  };
}

/**
 * `calcGradAndDiagHess` (num_diff.cpp): central differences of step `HUMAN_SEQUENTIAL_CONVEX_EPSILON
 * / 2` either side, the diagonal clipped at zero as `CostFromFunc::convex`
 * clips it.
 * Parameter f: The function.
 * Parameter n: How many variables a point has.
 * Parameter variables: The variables the function reads.
 * Returns: The reader of the gradient and the Hessian, diagonal, at a point.
 */
function prepareDiagonalHessian(
  f: (x: readonly number[]) => number,
  n: number,
  variables: readonly number[],
): (x: readonly number[]) => IHumanSequentialConvexDerivatives {
  return (x: readonly number[]): IHumanSequentialConvexDerivatives => {
    const y: number = f(x);
    const gradient: number[] = new Array<number>(n).fill(0);
    const hessian: number[][] = square(n);
    for (const i of variables) {
      const plus: number[] = [...x];
      const minus: number[] = [...x];
      plus[i] = x[i]! + HUMAN_SEQUENTIAL_CONVEX_EPSILON / 2;
      minus[i] = x[i]! - HUMAN_SEQUENTIAL_CONVEX_EPSILON / 2;
      const yplus: number = f(plus);
      const yminus: number = f(minus);
      gradient[i] = (yplus - yminus) / HUMAN_SEQUENTIAL_CONVEX_EPSILON;
      hessian[i]![i] = Math.max(
        0,
        (yplus + yminus - 2 * y) /
          ((HUMAN_SEQUENTIAL_CONVEX_EPSILON * HUMAN_SEQUENTIAL_CONVEX_EPSILON) /
            4),
      );
    }
    return { gradient, hessian };
  };
}

/**
 * `calcGradHess` (num_diff.cpp): the forward-difference gradient and the
 * forward-difference Jacobian of it, symmetrised, kept on its positive
 * eigenvalues as `CostFromFunc::convex` keeps it.
 * Parameter f: The function.
 * Parameter n: How many variables a point has.
 * Parameter variables: The variables the function reads.
 * Returns: The reader of the gradient and the Hessian's positive part at a point.
 */
function prepareFullHessian(
  f: (x: readonly number[]) => number,
  n: number,
  variables: readonly number[],
): (x: readonly number[]) => IHumanSequentialConvexDerivatives {
  // The gradient and its Jacobian in the function's own variables.
  const forward: ReturnType<typeof prepareForwardGradient> =
    prepareForwardGradient(f, variables);
  function grad(at: readonly number[]): readonly number[] {
    const g: readonly number[] = forward(at);
    return variables.map((i: number): number => g[i]!);
  }
  const jacobianAt: ReturnType<typeof prepareForwardJacobian> =
    prepareForwardJacobian(grad, variables);
  return (x: readonly number[]): IHumanSequentialConvexDerivatives => {
    const own: readonly number[] = grad(x);
    const jacobian: number[][] = jacobianAt(x);
    const block: number[][] = positivePart(
      jacobian.map((row: number[], a: number): number[] =>
        variables.map(
          (_: number, b: number): number =>
            (row[variables[b]!]! + jacobian[b]![variables[a]!]!) / 2,
        ),
      ),
    );
    const gradient: number[] = new Array<number>(n).fill(0);
    const hessian: number[][] = square(n);
    variables.forEach((i: number, a: number): void => {
      gradient[i] = own[a]!;
      variables.forEach((j: number, b: number): void => {
        hessian[i]![j] = block[a]![b]!;
      });
    });
    return { gradient, hessian };
  };
}

/**
 * `calcForwardNumGrad` (num_diff.cpp).
 * Parameter f: The function.
 * Parameter variables: The variables it reads.
 * Returns: The reader of the gradient at a point.
 */
function prepareForwardGradient(
  f: (x: readonly number[]) => number,
  variables: readonly number[],
): (x: readonly number[]) => readonly number[] {
  return (x: readonly number[]): readonly number[] => {
    const y: number = f(x);
    const out: number[] = new Array<number>(x.length).fill(0);
    for (const i of variables) {
      const pert: number[] = [...x];
      pert[i] = x[i]! + HUMAN_SEQUENTIAL_CONVEX_EPSILON;
      out[i] = (f(pert) - y) / HUMAN_SEQUENTIAL_CONVEX_EPSILON;
    }
    return out;
  };
}

/**
 * `calcForwardNumJac` (num_diff.cpp): row k the gradient of the function's
 * k-th value.
 * Parameter f: The function.
 * Parameter variables: The variables it reads.
 * Returns: The reader of the Jacobian at a point, rows the values and columns the
 * variables.
 */
function prepareForwardJacobian(
  f: (x: readonly number[]) => readonly number[],
  variables: readonly number[],
): (x: readonly number[]) => number[][] {
  return (x: readonly number[]): number[][] => {
    const y: readonly number[] = f(x);
    const columns: number[][] = x.map((): number[] => y.map((): number => 0));
    for (const i of variables) {
      const pert: number[] = [...x];
      pert[i] = x[i]! + HUMAN_SEQUENTIAL_CONVEX_EPSILON;
      const ypert: readonly number[] = f(pert);
      columns[i] = y.map(
        (yk: number, k: number): number =>
          (ypert[k]! - yk) / HUMAN_SEQUENTIAL_CONVEX_EPSILON,
      );
    }
    return y.map((_: number, k: number): number[] =>
      columns.map((column: number[]): number => column[k]!),
    );
  };
}

/**
 * The costs summed and the constraints' violations.
 * Parameter functions: The problem's functions.
 * Returns: The reader at a point.
 */
function prepareEvaluation(
  functions: IHumanSequentialConvexFunctions,
): (
  x: readonly number[],
) => IAutoMovieMotionHumanSequentialConvex.IEvaluation {
  // `Constraint::violation`: each constraint's values' violations summed.
  const violation: ((x: readonly number[]) => number)[] =
    functions.constraints.map((c: IHumanSequentialConvexConstraint) => {
      const missed: (v: number) => number = c.equality
        ? Math.abs
        : (v: number): number => Math.max(0, v);
      return (x: readonly number[]): number =>
        c.g(x).reduce((s: number, v: number): number => s + missed(v), 0);
    });
  return (
    x: readonly number[],
  ): IAutoMovieMotionHumanSequentialConvex.IEvaluation => {
    let objective: number = 0;
    for (const cost of functions.costs) objective += cost.f(x);
    const violations: number[] = violation.map(
      (read: (x: readonly number[]) => number): number => read(x),
    );
    return {
      objective,
      violation: violations.reduce((s: number, v: number): number => s + v, 0),
      greatest: Math.max(0, ...violations),
    };
  };
}

/**
 * The convex model about a point at a merit coefficient, in the step.
 * Parameter functions: The problem's functions.
 * Returns: The reader of the model from the point, its reading and the
 * coefficient.
 */
function prepareModel(
  functions: IHumanSequentialConvexFunctions,
): (
  x: readonly number[],
  reading: IAutoMovieMotionHumanSequentialConvex.IEvaluation,
  coefficient: number,
) => IAutoMovieMotionHumanSequentialConvex.IModel<readonly number[]> {
  const n: number = functions.low.length;
  const all: number[] = every(n);
  const derivatives: readonly ReturnType<typeof prepareFullHessian>[] =
    functions.costs.map((cost: IHumanSequentialConvexCost) =>
      (cost.full ? prepareFullHessian : prepareDiagonalHessian)(
        cost.f,
        n,
        cost.variables ?? all,
      ),
    );
  const constraints: readonly IConstraint[] = functions.constraints.map(
    (c: IHumanSequentialConvexConstraint, ci: number): IConstraint => {
      const own: readonly number[] = c.variables ?? all;
      return {
        g: c.g,
        equality: c.equality,
        own,
        jacobian: prepareForwardJacobian(c.g, own),
        key: `g|${ci}|`,
      };
    },
  );
  const bounded: readonly IBound[] = all.map(
    (i: number): IBound => ({
      i,
      low: functions.low[i]!,
      high: functions.high[i]!,
      row: { key: `t|${i}`, index: [i], coef: [1] },
    }),
  );
  return (
    x: readonly number[],
    reading: IAutoMovieMotionHumanSequentialConvex.IEvaluation,
    coefficient: number,
  ): IAutoMovieMotionHumanSequentialConvex.IModel<readonly number[]> => {
    const gradient: number[] = new Array<number>(n).fill(0);
    const hessian: number[][] = square(n);
    for (const read of derivatives) {
      const d: IHumanSequentialConvexDerivatives = read(x);
      for (let i: number = 0; i < n; ++i) {
        gradient[i]! += d.gradient[i]!;
        for (let j: number = 0; j < n; ++j)
          hessian[i]![j]! += d.hessian[i]![j]!;
      }
    }
    const rows: IAutoMovieMotionHumanQuadraticProgram.IRow[] =
      constraints.flatMap((
        { g, equality, own, jacobian, key }: IConstraint,
      ) => {
        const value: readonly number[] = g(x);
        const slopes: number[][] = jacobian(x);
        return value.map(
          (v: number, k: number): IAutoMovieMotionHumanQuadraticProgram.IRow => ({
            key: `${key}${k}`,
            index: [...own],
            coef: own.map((i: number): number => slopes[k]![i]!),
            l: equality ? -v : -Infinity,
            u: -v,
            weight: coefficient,
          }),
        );
      });
    const program: IAutoMovieMotionHumanQuadraticProgram.IProblem = {
      n,
      band: n - 1,
      p: all.map((i: number): Float64Array =>
        Float64Array.from(
          { length: n - i },
          (_: unknown, k: number): number => hessian[i]![i + k]!,
        ),
      ),
      q: Float64Array.from(gradient),
      rows,
    };
    const value: ReturnType<typeof prepareHumanQuadraticValue> =
      prepareHumanQuadraticValue(program);
    const interior = prepareHumanQuadraticInteriorBox(
      program,
      bounded.map(({ row }: IBound) => ({ ...row, l: 0, u: 0 })),
    );
    return {
      solve: (
        box: number,
      ): IAutoMovieMotionHumanSequentialConvex.IStep<readonly number[]> => {
        // setTrustBoxConstraints: the box about the point within the bounds.
        const trust: IAutoMovieMotionHumanQuadraticProgram.IRow[] = bounded.map(
          ({ i, low, high, row }: IBound) => ({
            ...row,
            l: Math.max(-box, low - x[i]!),
            u: Math.min(box, high - x[i]!),
          }),
        );
        const solved: IAutoMovieMotionHumanQuadraticProgram.IState | undefined =
          interior(trust).state;
        if (solved === undefined)
          return { trial: x, merit: Infinity, failed: true };
        return {
          trial: x.map((v: number, i: number): number => v + solved.x[i]!),
          merit: reading.objective + value(solved.x),
          failed: false,
        };
      },
    };
  };
}

/**
 * A constraint with its variables, its Jacobian and its rows' key.
 */
interface IConstraint {
  g: IHumanSequentialConvexConstraint["g"];
  equality: boolean;
  own: readonly number[];
  jacobian: ReturnType<typeof prepareForwardJacobian>;
  key: string;
}

/**
 * A variable's bounds and its trust row, whose ends each box sets.
 */
interface IBound {
  i: number;
  low: number;
  high: number;
  row: Omit<IAutoMovieMotionHumanQuadraticProgram.IRow, "l" | "u">;
}

/**
 * A symmetric matrix's positive part, Σ max(λ, 0) v vᵀ over its eigenpairs,
 * the eigenpairs by the cyclic Jacobi method (Golub and Van Loan 2013,
 * "Matrix Computations", 4th ed., section 8.5.3, each rotation the symmetric
 * Schur decomposition of Algorithm 8.5.1), swept until the off-diagonal
 * vanishes to the double's precision.
 */
function positivePart(a: number[][]): number[][] {
  const n: number = a.length;
  const m: number[][] = a.map((row: number[]): number[] => [...row]);
  const v: number[][] = square(n).map((row: number[], i: number): number[] =>
    row.map((_: number, j: number): number => (i === j ? 1 : 0)),
  );
  const scale: number = a.reduce(
    (s: number, row: number[]): number =>
      s + row.reduce((t: number, e: number): number => t + e * e, 0),
    0,
  );
  function off(): number {
    let s: number = 0;
    for (let i: number = 0; i < n; ++i)
      for (let j: number = 0; j < n; ++j) if (i !== j) s += m[i]![j]! ** 2;
    return s;
  }
  while (off() > Number.EPSILON ** 2 * scale)
    for (let p: number = 0; p < n - 1; ++p)
      for (let q: number = p + 1; q < n; ++q) {
        if (m[p]![q] === 0) continue;
        const tau: number = (m[q]![q]! - m[p]![p]!) / (2 * m[p]![q]!);
        const t: number =
          (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c: number = 1 / Math.sqrt(1 + t * t);
        const s: number = t * c;
        for (let k: number = 0; k < n; ++k) {
          const mkp: number = m[k]![p]!;
          const mkq: number = m[k]![q]!;
          m[k]![p] = c * mkp - s * mkq;
          m[k]![q] = s * mkp + c * mkq;
        }
        for (let k: number = 0; k < n; ++k) {
          const mpk: number = m[p]![k]!;
          const mqk: number = m[q]![k]!;
          m[p]![k] = c * mpk - s * mqk;
          m[q]![k] = s * mpk + c * mqk;
        }
        for (let k: number = 0; k < n; ++k) {
          const vkp: number = v[k]![p]!;
          const vkq: number = v[k]![q]!;
          v[k]![p] = c * vkp - s * vkq;
          v[k]![q] = s * vkp + c * vkq;
        }
      }
  return square(n).map((row: number[], i: number): number[] =>
    row.map((_: number, j: number): number => {
      let s: number = 0;
      for (let k: number = 0; k < n; ++k)
        if (m[k]![k]! > 0) s += m[k]![k]! * v[i]![k]! * v[j]![k]!;
      return s;
    }),
  );
}

/**
 * The index of each of a point's variables.
 */
function every(n: number): number[] {
  return Array.from({ length: n }, (_: unknown, i: number): number => i);
}

/**
 * An n-by-n matrix of zeros.
 */
function square(n: number): number[][] {
  return Array.from({ length: n }, (): number[] =>
    new Array<number>(n).fill(0),
  );
}
