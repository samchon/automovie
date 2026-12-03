import type { IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";

import type { IHumanQuadraticWorkspaceFactor } from "./IHumanQuadraticWorkspaceFactor";
import { prepareHumanQuadraticResiduals } from "./prepareHumanQuadraticResiduals";
import { prepareHumanQuadraticPolish } from "./prepareHumanQuadraticPolish";
import type { IHumanQuadraticBandResiduals } from "./IHumanQuadraticBandResiduals";
import { prepareHumanQuadraticBandFactor } from "./prepareHumanQuadraticBandFactor";
import { prepareHumanQuadraticSubstitute } from "./prepareHumanQuadraticSubstitute";
import { prepareHumanQuadraticBandInfeasible } from "./prepareHumanQuadraticBandInfeasible";
import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import { prepareHumanQuadraticPreparationFactor } from "./prepareHumanQuadraticPreparationFactor";

/*
 * Run the existing OSQP iteration on admitted, equilibrated numeric data.
 * Public one-shot solves and fixed-matrix models share this numeric owner.
 * Parameter s: Admitted equilibrated matrices; its intervals are not read.
 * Parameter tolerance: The public solver's unchanged relative residual tolerance.
 * Returns: The reader of fresh unscaled iterates with the existing termination
 * diagnostics and their initial factor, from the current row keys, the scaled
 * intervals, the optional warm iterates or multipliers, and the initial factor
 * left by a preceding solve of the same numeric model.
 * For incompatible warm data.
 */
export function prepareHumanQuadraticSolve(
  s: IHumanQuadraticBandScaled,
  tolerance: number,
): (
  rows: readonly Pick<IAutoMovieMotionHumanQuadraticProgram.IRow, "key">[],
  bounds: Bounds,
  warm?: IAutoMovieMotionHumanQuadraticProgram.IState,
  duals?: readonly (number | undefined)[],
  previous?: IHumanQuadraticInitial,
) => IHumanQuadraticSolveResult {
  const {
    n,
    m,
    c,
    q,
    start,
    cols,
    vals,
    singleton,
    d,
    e,
    transpose: order,
  }: IHumanQuadraticBandScaled = s;
  const factored: ReturnType<typeof prepareHumanQuadraticBandFactor> =
    prepareHumanQuadraticBandFactor(s, SIGMA);
  const initial: ReturnType<typeof prepareHumanQuadraticPreparationFactor> =
    prepareHumanQuadraticPreparationFactor(s, SIGMA, factored);
  const residuals: ReturnType<typeof prepareHumanQuadraticResiduals> =
    prepareHumanQuadraticResiduals(s);
  const polish: ReturnType<typeof prepareHumanQuadraticPolish> =
    prepareHumanQuadraticPolish(s, DELTA, REFINE);
  return (
    rows: readonly Pick<IAutoMovieMotionHumanQuadraticProgram.IRow, "key">[],
    bounds: Bounds,
    warm?: IAutoMovieMotionHumanQuadraticProgram.IState,
    duals?: readonly (number | undefined)[],
    previous?: IHumanQuadraticInitial,
  ): IHumanQuadraticSolveResult => {
    const { lo, hi, weight }: Bounds = bounds;
    const stepsAt: ReturnType<typeof prepareSteps> = prepareSteps(bounds);
    const infeasible: ReturnType<typeof prepareHumanQuadraticBandInfeasible> =
      prepareHumanQuadraticBandInfeasible({ ...s, ...bounds }, INFEASIBLE);

    // Each row's step size: an equality row's a thousand times the step, a
    // row bounded on neither side the least (section 5.2).
    let base: number = RHO0;
    let { rho, thresholds, softUpper, softLower }: ISteps = stepsAt(base);
    const baseline: IHumanQuadraticInitial =
      previous !== undefined &&
      rho.every((step: number, r: number): boolean => step === previous.rho[r])
        ? previous
        : { rho, substitute: prepareHumanQuadraticSubstitute(initial(rho)) };
    let substitute: ReturnType<typeof prepareHumanQuadraticSubstitute> =
      baseline.substitute;

    // The iterates in the scaled problem: x̄ = D⁻¹x, z̄ = E z, ȳ = c E⁻¹ y.
    let x: Float64Array = new Float64Array(n);
    let z: Float64Array = new Float64Array(m);
    let y: Float64Array = new Float64Array(m);
    if (warm !== undefined) {
      if (warm.x.length !== n || warm.z.length !== m || warm.y.length !== m)
        throw new RangeError("Malformed quadratic warm start");
      for (let i: number = 0; i < n; ++i) x[i] = warm.x[i]! / d[i]!;
      for (let r: number = 0; r < m; ++r) {
        z[r] = warm.z[r]! * e[r]!;
        y[r] = (c * warm.y[r]!) / e[r]!;
      }
    } else
      for (let r: number = 0; r < m; ++r) {
        // A solve of new rows starts from the multipliers of the rows they
        // linearise again (`Q.IRow.key`), the primal at the iterate itself.
        const known: number | undefined =
          rows[r]!.key === undefined ? undefined : duals?.[r];
        if (known !== undefined) y[r] = (c * known) / e[r]!;
        z[r] = Math.min(hi[r]!, Math.max(lo[r]!, 0));
      }
    let rowRhs: Float64Array = rho.map(
      (step: number, r: number): number => step * z[r]! - y[r]!,
    );
    let status: IAutoMovieMotionHumanQuadraticProgram.IState["status"] =
      "unfinished";
    const residual: IHumanQuadraticSolveResidual = {
      primal: Infinity,
      dual: Infinity,
    };
    for (let it: number = 0; it < ITERATIONS; ++it) {
      const check: boolean = (it + 1) % CHECK === 0 || it + 1 === ITERATIONS;

      // Column gathers preserve each rhs component's original row/duplicate
      // sequence, including its initial SIGMA*x-q.
      const rhs: Float64Array = new Float64Array(n);
      for (let i: number = 0; i < n; ++i) {
        let value: number = SIGMA * x[i]! - q[i]!;
        const end: number = order.start[i + 1]!;
        for (let a: number = order.start[i]!; a < end; ++a)
          value += vals[order.entries[a]!]! * rowRhs[order.rows[a]!]!;
        rhs[i] = value;
      }
      const xt: Float64Array = substitute(rhs);
      for (let i: number = 0; i < n; ++i)
        x[i] = ALPHA * xt[i]! + (1 - ALPHA) * x[i]!;

      // Only a termination/certificate check reads the previous multipliers;
      // every row update reads only its own unchanged y entry and shared xt.
      const before: Float64Array | undefined = check
        ? Float64Array.from(y)
        : undefined;

      // x does not enter these row products or prox steps; consume each
      // unchanged xt product directly instead of storing a separate vector.
      for (let r: number = 0; r < m; ++r) {
        let product: number = 0;
        const single: number = singleton[r]!;
        if (single >= 0) product = 0 + vals[single]! * xt[cols[single]!]!;
        else {
          const end: number = start[r + 1]!;
          for (let a: number = start[r]!; a < end; ++a)
            product += vals[a]! * xt[cols[a]!]!;
        }
        const step: number = rho[r]!;
        const multiplier: number = y[r]!;
        const relaxed: number = ALPHA * product + (1 - ALPHA) * z[r]!;
        const v: number = relaxed + multiplier / step;
        const l: number = lo[r]!;
        const u: number = hi[r]!;
        let next: number;
        if (weight[r]! < 0) next = Math.min(u, Math.max(l, v));
        else {
          const t: number = thresholds[r]!;
          next =
            v > softUpper[r]!
              ? v - t
              : v > u
                ? u
                : v < softLower[r]!
                  ? v + t
                  : v < l
                    ? l
                    : v;
        }
        const nextY: number = multiplier + step * (relaxed - next);
        y[r] = nextY;
        z[r] = next;
        rowRhs[r] = step * next - nextY;
      }
      if (before === undefined) continue;

      // Termination on the unscaled residuals (section 3.4).
      const at: IHumanQuadraticBandResiduals = residuals(x, z, y);
      residual.primal = at.primal;
      residual.dual = at.dual;
      if (
        at.primal <= ABSOLUTE + tolerance * at.primalScale &&
        at.dual <= ABSOLUTE + tolerance * at.dualScale
      ) {
        status = "solved";
        break;
      }

      // A certificate of primal infeasibility of the hard rows (section 3.4).
      if (infeasible(y, before)) {
        status = "infeasible";
        break;
      }

      // The step size balancing the scaled residuals (section 5.2).
      const ratio: number = Math.sqrt(
        at.scaledPrimal /
          Math.max(1e-12, at.scaledPrimalScale) /
          Math.max(1e-12, at.scaledDual / Math.max(1e-12, at.scaledDualScale)),
      );
      const next: number = Math.min(RHO_MAX, Math.max(RHO_MIN, base * ratio));
      if (next > ADAPT * base || next < base / ADAPT) {
        base = next;
        ({ rho, thresholds, softUpper, softLower } = stepsAt(base));
        rowRhs = rho.map(
          (step: number, r: number): number => step * z[r]! - y[r]!,
        );
        const factor: IHumanQuadraticWorkspaceFactor = factored(rho);
        substitute = prepareHumanQuadraticSubstitute(factor);
      }
    }

    // Polishing on the active set (section 4).
    if (status === "solved") {
      const polished: ReturnType<typeof polish> = polish(bounds, z, y);
      const at: IHumanQuadraticBandResiduals = residuals(
        polished.x,
        polished.z,
        polished.y,
        polished.products,
      );
      const primalOk: boolean =
        at.primal <= residual.primal ||
        at.primal <= ABSOLUTE + tolerance * at.primalScale;
      const dualOk: boolean =
        at.dual <= residual.dual ||
        at.dual <= ABSOLUTE + tolerance * at.dualScale;
      if (primalOk && dualOk) {
        x = polished.x;
        z = polished.z;
        y = polished.y;
        residual.primal = at.primal;
        residual.dual = at.dual;
        status = "polished";
      }
    }

    // The iterates after their final scaled use:
    // x = D x̄, z = E⁻¹ z̄, y = E ȳ / c.
    return {
      state: {
        x: x.map((v: number, i: number): number => d[i]! * v),
        z: z.map((v: number, r: number): number => v / e[r]!),
        y: y.map((v: number, r: number): number => (e[r]! * v) / c),
        status,
        residual,
      },
      initial: baseline,
    };
  };
}

/* The initial step sizes and the immutable factor of one fixed numeric model. */
export interface IHumanQuadraticInitial {
  rho: Readonly<Float64Array>;
  substitute: ReturnType<typeof prepareHumanQuadraticSubstitute>;
}

/* A solve's answer and the initial factor the same model can use again. */
export interface IHumanQuadraticSolveResult {
  state: IAutoMovieMotionHumanQuadraticProgram.IState;
  initial: IHumanQuadraticInitial;
}

/*
 * The rows' step sizes and what they set.
 * Parameter bounds: The scaled intervals and weights.
 * Returns: The reader at a base step size.
 */
function prepareSteps({ lo, hi, weight }: Bounds): (base: number) => ISteps {
  return (base: number): ISteps => {
    const rho: Float64Array = lo.map((l: number, r: number): number =>
      l === -Infinity && hi[r] === Infinity
        ? RHO_MIN
        : l === hi[r]
          ? EQUALITY * base
          : base,
    );
    const thresholds: Float64Array = rho.map((step: number, r: number): number =>
      weight[r]! < 0 ? 0 : weight[r]! / step,
    );
    return {
      rho,
      thresholds,
      softUpper: hi.map((u: number, r: number): number => u + thresholds[r]!),
      softLower: lo.map((l: number, r: number): number => l - thresholds[r]!),
    };
  };
}

/*
 * Each row's step size, its soft threshold and the soft cuts past its ends.
 */
interface ISteps {
  rho: Float64Array;
  thresholds: Float64Array;
  softUpper: Float64Array;
  softLower: Float64Array;
}

/*
 * The scaled intervals and weights of one solve.
 */
type Bounds = Pick<IHumanQuadraticBandScaled, "lo" | "hi" | "weight">;

type IHumanQuadraticSolveResidual = { primal: number; dual: number };

/*
 * The step size the solve starts from (OSQP's default).
 */
const RHO0: number = 0.1;

/*
 * The least and the greatest step size (OSQP's bounds).
 */
const RHO_MIN: number = 1e-6;
const RHO_MAX: number = 1e6;

/*
 * An equality row's step size as a multiple of the others' (OSQP's).
 */
const EQUALITY: number = 1e3;

/*
 * The factor the estimated step size must leave the current one by before the
 * system is factored again (OSQP's adaptive tolerance).
 */
const ADAPT: number = 5;

/*
 * The proximal term that keeps the step's system definite (OSQP's σ).
 */
const SIGMA: number = 1e-6;

/*
 * Over-relaxation (OSQP's α).
 */
const ALPHA: number = 1.6;

/*
 * ADMM iterations per solve at most, a guard behind the residual test (OSQP's
 * default).
 */
const ITERATIONS: number = 4000;

/*
 * Iterations between two residual tests (OSQP's default).
 */
const CHECK: number = 25;

/*
 * The residual tests' absolute tolerance (OSQP's default); the public owner
 * supplies its unchanged relative tolerance.
 */
const ABSOLUTE: number = 1e-3;

/*
 * The primal infeasibility certificate's tolerance (OSQP's default).
 */
const INFEASIBLE: number = 1e-4;

/*
 * The polishing system's regularisation (OSQP's δ).
 */
const DELTA: number = 1e-6;

/*
 * Iterative refinement steps of the polishing solve (OSQP's default).
 */
const REFINE: number = 3;
