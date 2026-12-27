import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryResectionRefinement,
} from "@automovie/interface";

import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { stepRecoveryMapPose } from "../camera-calibration/stepRecoveryMapPose";
import type { IRecoveryDesignStep } from "../least-squares/IRecoveryDesignStep";
import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import type { IRecoveryLeastSquaresRules } from "../least-squares/IRecoveryLeastSquaresRules";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { factorRecoveryDesignStep } from "../least-squares/factorRecoveryDesignStep";
import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Refine one calibrated camera against fixed world landmarks and paired
 * pixel observations.
 *
 * A pixel gives two residuals and the pose has six unknowns, so three points
 * are the least it can use. Points that leave a direction unseen are refused by
 * the rank of the design.
 */
export function refineRecoveryResection(
  initial: IAutoMovieRecoveryMapPose,
  points: readonly (readonly [number, number, number])[],
  pixels: readonly (readonly [number, number])[],
  intrinsic: readonly number[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraMapBudget,
  checkpoint: () => void,
  rules: IRecoveryLeastSquaresRules = RECOVERY_LEAST_SQUARES_RULES,
): IAutoMovieRecoveryResectionRefinement.IResult {
  if (points.length !== pixels.length)
    throw new Error("camera-resection: paired points required");
  if (2 * points.length < UNKNOWNS)
    throw new RecoverySolverRefusal(
      "missingEvidence",
      "camera-resection: fewer pixel coordinates than unknowns of the pose",
    );
  function evaluate(pose: IAutoMovieRecoveryMapPose): IEvaluation | null {
    const projections: IAutoMovieRecoveryMapProjection[] = [];
    let cost: number = 0;
    for (let at: number = 0; at < points.length; at++) {
      const value: IAutoMovieRecoveryMapProjection | null =
        projectRecoveryMapPoint(pose, points[at]!, intrinsic);
      if (value === null) return null;
      const pixel: readonly [number, number] = pixels[at]!;
      cost += measureRecoverySoftLoss(
        AutoMovieGeometryMath.hypot(value.pixel[0] - pixel[0], value.pixel[1] - pixel[1]),
        policy.lossScalePx,
      ).cost;
      projections.push(value);
    }
    return { cost, projections };
  }
  const pose: IAutoMovieRecoveryMapPose = {
    rotation: initial.rotation.slice(),
    translation: [...initial.translation],
  };
  const measured: IEvaluation | null = evaluate(pose);
  if (measured === null)
    throw new RecoverySolverRefusal("seed", "camera-resection: initial nonpositive landmark depth");
  let minimumDesignRatio: number = Infinity;
  const fit: IRecoveryLeastSquaresFit<IAutoMovieRecoveryMapPose, IEvaluation, undefined> = refineRecoveryLeastSquares(
    pose,
    measured,
    {
      evaluate,
      factor: (
        _: IAutoMovieRecoveryMapPose,
        { projections }: IEvaluation,
      ): IRecoveryDesignStep => {
        const rows: number[][] = [];
        const right: number[] = [];
        for (let at: number = 0; at < projections.length; at++) {
          const { pixel, cameraJacobian }: IAutoMovieRecoveryMapProjection = projections[at]!;
          const residual: number[] = [pixel[0] - pixels[at]![0], pixel[1] - pixels[at]![1]];
          const { weight } = measureRecoverySoftLoss(AutoMovieGeometryMath.hypot(residual[0]!, residual[1]!), policy.lossScalePx);
          for (let axis: number = 0; axis < 2; axis++) {
            rows.push(cameraJacobian[axis]!.map((value: number): number => value * weight));
            right.push(-residual[axis]! * weight);
          }
        }
        const design: IRecoveryDesignStep =
          factorRecoveryDesignStep({ rows, right }, policy.minimumDesignSingularRatio, budget);
        minimumDesignRatio = Math.min(minimumDesignRatio, design.designRatio);
        return design;
      },
      move: stepRecoveryMapPose,
      poll: (stage: "model" | "trial"): undefined => {
        if (stage === "model") checkpoint();
      },
    },
    budget.maxRefinementIterations,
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
      "camera-resection: no damped step decreases the pixel objective",
    );
  return {
    pose: fit.state,
    converged: termination !== "iteration-budget",
    iterations: fit.iterations,
    acceptedSteps: fit.acceptedSteps,
    initialCost: measured.cost,
    finalCost: fit.evaluation.cost,
    minimumDesignRatio,
    termination,
  };
}

/** Three turns and three translations. */
const UNKNOWNS: number = 6;

interface IEvaluation {
  readonly cost: number;
  readonly projections: readonly IAutoMovieRecoveryMapProjection[];
}
