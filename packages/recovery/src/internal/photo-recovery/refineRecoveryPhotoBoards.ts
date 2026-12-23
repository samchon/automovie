import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryRegularizationUpdate,
  IAutoMovieResult,
} from "@automovie/interface";

import { updateRecoveryRegularization } from "../camera-sparse-fit/updateRecoveryRegularization";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { undecidedRecoveryFinding } from "../operation-results/undecidedRecoveryFinding";
import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoBoardDesign } from "./IRecoveryPhotoBoardDesign";
import type { IRecoveryPhotoBoardFit } from "./IRecoveryPhotoBoardFit";
import type { IRecoveryPhotoBoardSolution } from "./IRecoveryPhotoBoardSolution";
import type { IRecoveryPhotoBoardState } from "./IRecoveryPhotoBoardState";
import type { IRecoveryPhotoBoardTrial } from "./IRecoveryPhotoBoardTrial";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoStep } from "./IRecoveryPhotoStep";
import { evaluateRecoveryPhotoTrial } from "./evaluateRecoveryPhotoTrial";
import { factorRecoveryPhotoStep } from "./factorRecoveryPhotoStep";
import { linearizeRecoveryPhotoBoards } from "./linearizeRecoveryPhotoBoards";
import { stepRecoveryPhotoBoards } from "./stepRecoveryPhotoBoards";

/**
 * Refine a compact camera calibration under fixed image support.
 *
 * Require full undamped rank before each trial. Singular camera modes
 * cannot be settled by regularization. Use Ceres's monotonic acceptance,
 * radius bounds and retry factors. Solve the bounded dense design by
 * original-row QR and Jacobi SVD, rejecting oversized inputs up front.
 * https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/internal/ceres/levenberg_marquardt_strategy.cc
 * https://github.com/ceres-solver/ceres-solver/blob/70d6efc7c7562865e8939afae5ef15846369b6b1/include/ceres/solver.h#L274-L283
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
  null
> {
  let state: IRecoveryPhotoBoardState = initial;
  let current: IRecoveryPhotoBoardTrial | null = evaluateRecoveryPhotoTrial(
    views,
    state,
    policy.lossPx,
  );
  if (current === null)
    return undecidedRecoveryFinding(
      path,
      { termination: "seed" },
      "A valid starting pose and chart with positive corner depth.",
      "photo-board: invalid starting pose or chart",
      "Provide a starting pose and lens with positive depth on all anchors.",
    );
  let damping: number = 1e-4;
  let rejection: number = 2;
  let design: IRecoveryPhotoBoardDesign | null = null;
  let fit: IRecoveryPhotoStep | null = null;
  for (let trial: number = 0; trial <= budget.maxRefinementIterations; trial++) {
    if (design === null || fit === null) {
      design = linearizeRecoveryPhotoBoards(current, state.lens, columns);
      if (design === null)
        return undecidedRecoveryFinding(
          path,
          {
            termination: "singular",
            residual: current.maximumErrorPx,
            bound: policy.tolerancePx,
            unit: "px",
          },
          "A nonsingular board projection Jacobian.",
          "photo-board: invalid projection derivative",
          "Supply well-conditioned board views with positive depth.",
        );
      fit = factorRecoveryPhotoStep(design, policy.minimumRatio, budget);
      // Detects overflow of this operation's own gradient norm arithmetic.
      if (fit.gradient === Infinity)
        return undecidedRecoveryFinding(
          path,
          {
            termination: "nonfinite",
            residual: current.maximumErrorPx,
            bound: policy.tolerancePx,
            unit: "px",
          },
          "A representable Gauss-Newton gradient.",
          "photo-board: undecided gradient overflow",
          "Rescale board geometry or improve the initial pose estimate.",
        );
      if (fit.gradient <= policy.gradientPx) {
        if (current.maximumErrorPx > policy.tolerancePx)
          return {
            success: false,
            value: null,
            errors: [
              recoveryFinding(
                path,
                "refused",
                "photo-board: anchor reprojection exceeds tolerance",
              ),
            ],
          };
        let radius: number = 0;
        for (const group of current.rays)
          for (const ray of group)
            radius = Math.max(radius, Math.hypot(ray.x, ray.y));
        const surplus: number = design.right.length - columns.length - 6 * state.poses.length;
        const spread: number = Math.hypot(...design.right) / Math.sqrt(surplus);
        const { designRatio, unitDeviations } = fit;
        return {
          success: true,
          value: {
            ...state,
            radius,
            maximumErrorPx: current.maximumErrorPx,
            designRatio,
            deviations: surplus > 0
              ? columns.map((_: readonly number[], k: number): number => spread * unitDeviations[k]!)
              : null,
          },
        };
      }
    }
    if (trial === budget.maxRefinementIterations) break;
    const step: number[] = fit.solve(damping);
    // Detects overflow of this operation's own damped linear solve.
    let stepOverflow: boolean = false;
    for (let k: number = 0; k < step.length; k++) {
      if (Math.abs(step[k]!) === Infinity) {
        stepOverflow = true;
        break;
      }
    }
    if (stepOverflow)
      return undecidedRecoveryFinding(
        path,
        {
          termination: "nonfinite",
          residual: current.maximumErrorPx,
          bound: policy.tolerancePx,
          unit: "px",
        },
        "A representable Gauss-Newton parameter increment.",
        "photo-board: undecided camera increment overflow",
        "Improve conditioning or supply better-separated board orientations.",
      );
    // With right = -r, the undamped model decrease is bᵀJd - ‖Jd‖²/2.
    let predicted: number = 0;
    const designRows: readonly (readonly number[])[] = design.rows;
    const designRight: readonly number[] = design.right;
    for (let i: number = 0; i < designRows.length; i++) {
      const row: readonly number[] = designRows[i]!;
      let change: number = 0;
      for (let k: number = 0; k < row.length; k++) change += row[k]! * step[k]!;
      predicted += change * (designRight[i]! - change / 2);
    }
    // Detects overflow of this operation's own predicted-decrease sum.
    const candidate: IRecoveryPhotoBoardState | null =
      predicted > 0 && predicted !== Infinity
        ? stepRecoveryPhotoBoards(state, step, columns)
        : null;
    const next: IRecoveryPhotoBoardTrial | null =
      candidate === null
        ? null
        : evaluateRecoveryPhotoTrial(views, candidate, policy.lossPx);
    if (candidate !== null && next !== null) {
      const update: IAutoMovieRecoveryRegularizationUpdate =
        updateRecoveryRegularization(
          damping,
          current.cost - next.cost,
          predicted,
        );
      // Detects overflow of this operation's own gain ratio.
      if (
        update.supported &&
        update.ratio !== null &&
        update.ratio > 1e-3 &&
        update.ratio !== Infinity
      ) {
        state = candidate;
        current = next;
        design = null;
        fit = null;
        damping = Math.max(1e-16, update.damping);
        rejection = 2;
        continue;
      }
    }
    damping *= rejection;
    rejection *= 2;
    if (damping >= 1e32)
      return undecidedRecoveryFinding(
        path,
        {
          termination: "stalled",
          residual: current.maximumErrorPx,
          bound: policy.tolerancePx,
          unit: "px",
        },
        "A convergent trust-region step before damping reaches 1e32.",
        "photo-board: trust region exhausted before convergence",
        "Supply better-conditioned views or relax the gradient stopping tolerance.",
      );
  }
  return undecidedRecoveryFinding(
    path,
    {
      termination: "exhausted",
      residual: current.maximumErrorPx,
      bound: policy.tolerancePx,
      required: budget.maxRefinementIterations + 1,
      limit: budget.maxRefinementIterations,
      unit: "px",
    },
    "Convergence within the declared refinement iteration budget.",
    "photo-board: refinement budget exhausted",
    "Increase maxRefinementIterations or improve the initial board seed.",
  );
}
