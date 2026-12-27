import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPoseRefinement,
  IAutoMovieRecoveryEpipolarErrorsMeasurement,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryPoseModelCreation,
  IAutoMovieRecoveryPoseResidualsLinearize,
} from "../contracts";

import { createRecoveryPoseModel } from "../camera-calibration/createRecoveryPoseModel";
import { stepRecoveryRelativePose } from "../camera-calibration/stepRecoveryRelativePose";
import {
  linearizeRecoveryPoseResiduals,
} from "../camera-sparse-fit/linearizeRecoveryPoseResiduals";
import {
  measureRecoveryEpipolarErrors,
} from "../image-calibration/measureRecoveryEpipolarErrors";
import type { IRecoveryDesignStep } from "../least-squares/IRecoveryDesignStep";
import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresRules } from "../least-squares/IRecoveryLeastSquaresRules";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";
import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { noteRecoverySettings } from "../operation-settings/noteRecoverySettings";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";

/**
 * Refine one calibrated relative pose on an unchanged paired pixel subset.
 *
 * Each pair gives one residual, its signed Sampson distance, and the pose has
 * five unknowns, so five pairs are the least it can use. A setting without a
 * meaning is assumed and named in `findings`.
 */
export function refineRecoveryCameraPose(
  initial: IAutoMovieRecoveryCameraPoseRefinement.IInitial,
  firstPoints: readonly (readonly [number, number])[],
  secondPoints: readonly (readonly [number, number])[],
  first: IAutoMovieRecoveryCameraChartCreation.IResult,
  second: IAutoMovieRecoveryCameraChartCreation.IResult,
  given: IAutoMovieRecoveryCameraPoseRefinement.IPolicy,
  rules: IRecoveryLeastSquaresRules = RECOVERY_LEAST_SQUARES_RULES,
): IAutoMovieRecoveryCameraPoseRefinement.IResult {
  if (firstPoints.length !== secondPoints.length)
    throw new Error("camera-refinement: fixed paired subset required");
  const found: IAutoMovieRecoveryError.IAdmission[] = [];
  const policy: IAutoMovieRecoveryCameraPoseRefinement.IPolicy = settleRecoverySettings(
    given,
    "$policy",
    ["lossScalePx", "minimumDesignRatio", "maxIterations", "maxSweeps"],
    found,
  );
  if (firstPoints.length < UNKNOWNS)
    throw new RecoverySolverRefusal(
      "missingEvidence",
      "camera-refinement: fewer pairs than unknowns of the pose",
    );
  function evaluate(pose: IPose): IEvaluation | null {
    const model: IAutoMovieRecoveryPoseModelCreation.IResult =
      createRecoveryPoseModel(pose, first, second);
    const errors: IAutoMovieRecoveryEpipolarErrorsMeasurement.IResult =
      measureRecoveryEpipolarErrors(model.matrix, firstPoints, secondPoints);
    let cost: number = 0;
    for (const error of errors) {
      if (error === null) return null;
      cost +=
        measureRecoverySoftLoss(Math.abs(error.signedSampsonPx), policy.lossScalePx).cost;
    }
    return { model, cost };
  }
  // Two views fix the direction of the translation alone, so its length is one.
  const length: number = AutoMovieGeometryMath.norm(initial.translation);
  const pose: IPose = {
    rotation: initial.rotation.slice(),
    translation: [
      initial.translation[0] / length,
      initial.translation[1] / length,
      initial.translation[2] / length,
    ],
  };
  const measured: IEvaluation | null = evaluate(pose);
  if (measured === null)
    throw new RecoverySolverRefusal("seed", "camera-refinement: undefined initial pixel objective");
  let minimumLocalDesignRatio: number = Infinity;
  const fit: IRecoveryLeastSquaresFit<IPose, IEvaluation> = refineRecoveryLeastSquares(
    pose,
    measured,
    {
      evaluate,
      factor: (_: IPose, { model }: IEvaluation): IRecoveryDesignStep => {
        const linear: IAutoMovieRecoveryPoseResidualsLinearize.IResult =
          linearizeRecoveryPoseResiduals(model, firstPoints, secondPoints);
        const weights: number[] = linear.residuals.map(
          (residual: number): number =>
            measureRecoverySoftLoss(Math.abs(residual), policy.lossScalePx).weight,
        );
        const design: IRecoveryDesignStep = factorRecoveryDesignStep(
          {
            rows: linear.jacobian.map((
              row: readonly number[],
              at: number,
            ): number[] =>
              row.map((value: number): number => value * weights[at]!),
            ),
            right: linear.residuals.map((value: number, at: number): number => -value * weights[at]!),
          },
          policy.minimumDesignRatio,
          {
            maxSingularSweeps: policy.maxSweeps,
          },
        );
        minimumLocalDesignRatio = Math.min(minimumLocalDesignRatio, design.designRatio);
        return design;
      },
      move: (state: IPose, step: number[]): IPose =>
        stepRecoveryRelativePose(state, createRecoveryPoseModel(state, first, second).tangent, step),
    },
    policy.maxIterations,
    rules,
  );
  const { termination } = fit;
  if (
    termination === "stalled" ||
    termination === "nonfinite" ||
    termination === "interrupted"
  )
    throw new RecoverySolverRefusal(
      termination === "nonfinite" ? "nonfinite" : "stalled",
      "camera-refinement: no damped step decreases the pixel objective",
    );
  return noteRecoverySettings(
    {
      ...fit.state,
      fundamental: fit.evaluation.model.matrix,
      converged: termination !== "iteration-budget",
      termination,
      iterations: fit.iterations,
      acceptedSteps: fit.acceptedSteps,
      initialCost: measured.cost,
      finalCost: fit.evaluation.cost,
      minimumLocalDesignRatio,
    },
    found,
  );
}

/** Three turns and the direction of the baseline. */
const UNKNOWNS: number = 5;

interface IPose {
  rotation: number[];
  translation: [number, number, number];
}

interface IEvaluation {
  readonly model: IAutoMovieRecoveryPoseModelCreation.IResult;
  readonly cost: number;
}
