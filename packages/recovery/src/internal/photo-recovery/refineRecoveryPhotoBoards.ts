import type {
  IAutoMovieRecoveryRegularizationUpdate,
} from "@automovie/interface";

import { updateRecoveryRegularization } from "../camera-sparse-fit/updateRecoveryRegularization";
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
import { recoveryPhotoNumericalError } from "./recoveryPhotoNumericalError";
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
  freeLens: boolean,
  policy: IRecoveryPhotoCalibrationPolicy,
  budget: IRecoveryPhotoBoardBudget,
): IRecoveryPhotoBoardSolution {
  let state: IRecoveryPhotoBoardState = initial;
  let current: IRecoveryPhotoBoardTrial | null = evaluateRecoveryPhotoTrial(
    views,
    state,
    policy.lossPx,
  );
  if (current === null)
    throw recoveryPhotoNumericalError("photo-board: invalid starting pose or chart");
  let damping: number = 1e-4;
  let rejection: number = 2;
  let design: IRecoveryPhotoBoardDesign | null = null;
  let fit: IRecoveryPhotoStep | null = null;
  for (let trial: number = 0; trial <= budget.maxRefinementIterations; trial++) {
    if (design === null || fit === null) {
      design = linearizeRecoveryPhotoBoards(current, state.lens, freeLens);
      if (design === null)
        throw recoveryPhotoNumericalError("photo-board: invalid projection derivative");
      fit = factorRecoveryPhotoStep(design, policy.minimumRatio, budget);
      if (!Number.isFinite(fit.gradient))
        throw recoveryPhotoNumericalError("photo-board: unresolved gradient");
      if (fit.gradient <= policy.gradientPx) {
        if (current.maximumErrorPx > policy.tolerancePx)
          throw recoveryPhotoNumericalError("photo-board: anchor reprojection exceeds tolerance");
        let radius: number = 0;
        for (const group of current.rays)
          for (const ray of group)
            radius =
            Math.max(radius, Math.hypot(ray.x, ray.y));
        return { ...state, radius, maximumErrorPx: current.maximumErrorPx };
      }
    }
    if (trial === budget.maxRefinementIterations) break;
    const step: number[] = fit.solve(damping);
    if (!step.every(Number.isFinite))
      throw recoveryPhotoNumericalError("photo-board: unresolved camera increment");
    // With right = -r, the undamped model decrease is bᵀJd - ‖Jd‖²/2.
    let predicted: number = 0;
    for (const [i, row] of design.rows.entries()) {
      let change: number = 0;
      for (let k: number = 0; k < row.length; k++) change += row[k]! * step[k]!;
      predicted += change * (design.right[i]! - change / 2);
    }
    const candidate: IRecoveryPhotoBoardState | null = predicted > 0 && Number.isFinite(predicted)
      ? stepRecoveryPhotoBoards(state, step)
      : null;
    const next: IRecoveryPhotoBoardTrial | null = candidate === null
      ? null
      : evaluateRecoveryPhotoTrial(views, candidate, policy.lossPx);
    if (candidate !== null && next !== null) {
      const update: IAutoMovieRecoveryRegularizationUpdate =
        updateRecoveryRegularization(
          damping,
          current.cost - next.cost,
          predicted,
        );
      if (
        update.supported &&
        update.ratio !== null &&
        update.ratio > 1e-3 &&
        Number.isFinite(update.ratio)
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
      throw recoveryPhotoNumericalError("photo-board: trust region exhausted before convergence");
  }
  throw recoveryPhotoNumericalError("photo-board: refinement budget exhausted");
}
