import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type { IAutoMovieRecoveryError } from "../contracts";

import type { IRecoveryDesignStep } from "../least-squares/IRecoveryDesignStep";
import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";
import { recoveryNorm } from "../least-squares/recoveryNorm";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoBoardDesign } from "./IRecoveryPhotoBoardDesign";
import type { IRecoveryPhotoBoardFit } from "./IRecoveryPhotoBoardFit";
import type { IRecoveryPhotoBoardSolution } from "./IRecoveryPhotoBoardSolution";
import type { IRecoveryPhotoBoardState } from "./IRecoveryPhotoBoardState";
import type { IRecoveryPhotoBoardTrial } from "./IRecoveryPhotoBoardTrial";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import { evaluateRecoveryPhotoTrial } from "./evaluateRecoveryPhotoTrial";
import { linearizeRecoveryPhotoBoards } from "./linearizeRecoveryPhotoBoards";
import { stepRecoveryPhotoBoards } from "./stepRecoveryPhotoBoards";

/**
 * Refine a compact camera calibration under fixed image support.
 *
 * Require full undamped rank before each trial. Singular camera modes
 * cannot be settled by regularization, so an unseen one is refused.
 *
 * A search that stops early or misses the tolerance returns its last state with
 * that finding.
 */
export function refineRecoveryPhotoBoards(
  initial: IRecoveryPhotoBoardState,
  views: readonly IRecoveryPhotoBoardFit[],
  columns: readonly (readonly number[])[],
  policy: IRecoveryPhotoCalibrationPolicy,
  budget: IRecoveryPhotoBoardBudget,
  path: string = "$input.boards",
): IAutoMovieResult<
  IRecoveryPhotoBoardSolution,
  IAutoMovieRecoveryError.IUndecided | IAutoMovieRecoveryError.IDiagnostic,
  IRecoveryPhotoBoardSolution | null
> {
  const measured: IRecoveryPhotoBoardTrial | null = evaluateRecoveryPhotoTrial(
    views,
    initial,
    policy.lossPx,
  );
  if (measured === null)
    return undecidedRecoveryFinding(
      path,
      { termination: "seed" },
      "A valid starting pose and chart with positive corner depth.",
      "photo-board: invalid starting pose or chart",
      "Provide a starting pose and lens with positive depth on all anchors.",
    );
  const record: { last: { design: IRecoveryPhotoBoardDesign; factor: IRecoveryDesignStep } | null } = {
    last: null,
  };
  const fit: IRecoveryLeastSquaresFit<IRecoveryPhotoBoardState, IRecoveryPhotoBoardTrial> =
    refineRecoveryLeastSquares(
      initial,
      measured,
      {
        evaluate: (
          state: IRecoveryPhotoBoardState,
        ): IRecoveryPhotoBoardTrial | null =>
          evaluateRecoveryPhotoTrial(views, state, policy.lossPx),
        factor: (
          state: IRecoveryPhotoBoardState,
          trial: IRecoveryPhotoBoardTrial,
        ): IRecoveryDesignStep => {
          const design: IRecoveryPhotoBoardDesign | null =
            linearizeRecoveryPhotoBoards(trial, state.lens, columns);
          if (design === null)
            throw new RecoverySolverRefusal("singular", "photo-board: invalid projection derivative");
          const factor: IRecoveryDesignStep = factorRecoveryDesignStep(design, policy.minimumRatio, budget);
          record.last = { design, factor };
          return factor;
        },
        move: (
          state: IRecoveryPhotoBoardState,
          step: number[],
        ): IRecoveryPhotoBoardState | null =>
          stepRecoveryPhotoBoards(state, step, columns),
      },
      budget.maxRefinementIterations,
      // Only a stationary calibration is reported, so nothing else ends it.
      { ...RECOVERY_LEAST_SQUARES_RULES, gradient: policy.gradientPx, step: 0, cost: 0 },
    );
  const { state, evaluation, termination } = fit;
  const measurement = {
    residual: evaluation.maximumErrorPx,
    bound: policy.tolerancePx,
    unit: "px",
  } as const;
  const errors: (IAutoMovieRecoveryError.IUndecided | IAutoMovieRecoveryError.IDiagnostic)[] = [];
  if (termination === "iteration-budget")
    errors.push(...undecidedRecoveryFinding(
      path,
      {
        termination: "exhausted",
        ...measurement,
        required: budget.maxRefinementIterations + 1,
        limit: budget.maxRefinementIterations,
      },
      "Convergence within the declared refinement iteration budget.",
      "photo-board: refinement budget exhausted",
      "Increase maxRefinementIterations or improve the initial board seed.",
    ).errors);
  else if (termination === "nonfinite")
    errors.push(...undecidedRecoveryFinding(
      path,
      { termination: "nonfinite", ...measurement },
      "A representable Gauss-Newton gradient and increment.",
      "photo-board: undecided calibration step overflow",
      "Rescale board geometry or supply better-separated board orientations.",
    ).errors);
  else if (termination !== "gradient" || record.last === null)
    errors.push(...undecidedRecoveryFinding(
      path,
      { termination: "stalled", ...measurement },
      "A convergent trust-region step before the damping is exhausted.",
      "photo-board: trust region exhausted before convergence",
      "Supply better-conditioned views or relax the gradient stopping tolerance.",
    ).errors);
  if (record.last === null) return { success: false, value: null, errors };
  const settled: boolean = errors.length === 0;
  if (settled && evaluation.maximumErrorPx > policy.tolerancePx)
    errors.push(recoveryFinding(path, "refused", "photo-board: anchor reprojection exceeds tolerance"));
  let radius: number = 0;
  for (const group of evaluation.rays)
    for (const ray of group)
      radius = Math.max(radius, AutoMovieGeometryMath.hypot(ray.x, ray.y));
  const { design, factor } = record.last;
  const surplus: number = design.right.length -
    columns.length -
    6 * state.poses.length;
  const spread: number = recoveryNorm(design.right) / Math.sqrt(surplus);
  const value: IRecoveryPhotoBoardSolution = {
    ...state,
    radius,
    maximumErrorPx: evaluation.maximumErrorPx,
    designRatio: factor.designRatio,
    deviations: settled && surplus > 0
      ? factor.variances(columns.length).map(
          (value: number): number => spread * Math.sqrt(value),
        )
      : null,
  };
  return settled && errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}
