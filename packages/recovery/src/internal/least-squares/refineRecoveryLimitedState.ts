import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryLimitedFit,
  IAutoMovieRecoveryLimitedProblem,
} from "../contracts";

import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryDesignStep } from "./IRecoveryDesignStep";
import type { IRecoveryLimitedOutcome } from "./IRecoveryLimitedOutcome";
import { RECOVERY_LEAST_SQUARES_RULES } from "./RECOVERY_LEAST_SQUARES_RULES";
import { factorRecoveryDesignStep } from "./factorRecoveryDesignStep";
import { refineRecoveryWithinLimits } from "./refineRecoveryWithinLimits";

/**
 * Refine a caller's own state by its residuals and limits.
 *
 * @reference [LAPACK](https://github.com/Reference-LAPACK/lapack): the number of sweeps
 */
export function refineRecoveryLimitedState<State>(
  problem: IAutoMovieRecoveryLimitedProblem<State>,
  indifference: number,
  maxIterations: number,
  checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
): IAutoMovieResult<IAutoMovieRecoveryLimitedFit<State>, IAutoMovieRecoveryError.ICancelled, null> {
  type Interruption = Extract<ReturnType<typeof checkpoint>, { success: false }>;
  const count: number = problem.limits(problem.initial).length;
  const fit: IRecoveryLimitedOutcome<State, IEvaluation, Interruption> | null = refineRecoveryWithinLimits(
    problem.initial,
    {
      limits: count,
      evaluate: (
        state: State,
        weight: number,
        bend: number,
      ): IEvaluation | null => {
        const residuals: readonly number[] | null = problem.residuals(state);
        if (residuals === null) return null;
        const limits: readonly number[] = problem.limits(state);
        // A limit that overflowed in the caller's arithmetic fails the acceptance.
        if (!limits.every((value: number): boolean => value < 0)) return null;
        let barrier: number = 0;
        for (const value of limits) barrier -= AutoMovieGeometryMath.log(-value);
        const objective: number = residuals.reduce((
          sum: number,
          r: number,
        ): number => sum + (r * r) / 2, 0);
        return { objective, cost: objective + weight * barrier, residuals, limits, weight, bend };
      },
      factor: (
        state: State,
        { residuals, limits, weight, bend }: IEvaluation,
      ): IRecoveryDesignStep => {
        const slopes: IAutoMovieRecoveryLimitedProblem.ISlopes = problem.differentiate(state);
        const bends: NonNullable<typeof slopes.bends> = slopes.bends ?? [];
        // The barrier of `c` has the slope `w c' / -c` and the curvature `w (c' c'^T / c^2 + c'' / -c)`.
        const root: number = Math.sqrt(bend);
        return factorRecoveryDesignStep(
          {
            rows: [
              ...slopes.residuals,
              ...slopes.limits.map((
                slope: readonly number[],
                at: number,
              ): number[] =>
                slope.map((value: number): number => (value * root) / -limits[at]!)),
              ...bends.flatMap((
                rows: readonly (readonly number[])[],
                at: number,
              ): number[][] =>
                rows.map((row: readonly number[]): number[] =>
                  row.map((value: number): number => (value * root) / Math.sqrt(-limits[at]!)))),
            ],
            right: [
              ...residuals.map((r: number): number => -r),
              ...limits.map((): number => bend > 0 ? -weight / root : 0),
              ...bends.flatMap((
                rows: readonly (readonly number[])[],
              ): number[] => rows.map((): number => 0)),
            ],
          },
          0,
          // The sweeps of LAPACK's Jacobi decomposition, dgesvj.
          { maxSingularSweeps: 30 },
        );
      },
      move: (state: State, step: readonly number[]): State | null => problem.move(state, step),
      poll: (): Interruption | undefined => {
        const polled: ReturnType<typeof checkpoint> = checkpoint();
        return polled?.success === false ? polled : undefined;
      },
    },
    indifference,
    maxIterations,
    RECOVERY_LEAST_SQUARES_RULES,
  );
  if (fit === null)
    throw new RecoverySolverRefusal("seed", "limited-fit: the initial state is not within every limit");
  if (fit.interruption !== null) return fit.interruption;
  const { termination } = fit;
  if (termination === "nonfinite" || termination === "interrupted")
    throw new RecoverySolverRefusal("nonfinite", "limited-fit: the problem leaves the range of the numbers");
  return {
    success: true,
    value: {
      state: fit.state,
      converged: termination !== "iteration-budget" && termination !== "stalled",
      termination,
      iterations: fit.iterations,
      acceptedSteps: fit.acceptedSteps,
      objective: fit.evaluation.objective,
      gap: fit.gap,
      limits: fit.evaluation.limits,
    },
  };
}

interface IEvaluation {
  cost: number;
  objective: number;
  residuals: readonly number[];
  limits: readonly number[];
  weight: number;
  bend: number;
}
