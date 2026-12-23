import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapDesignFit,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryResectionRefinement,
} from "@automovie/interface";

import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { stepRecoveryMapPose } from "../camera-calibration/stepRecoveryMapPose";
import { solveRecoveryMapDesign } from "../camera-sparse-fit/solveRecoveryMapDesign";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";

/**
 * Refine one calibrated camera against fixed world landmarks and paired
 * pixel observations.
 */
export function refineRecoveryResection(
  initial: IAutoMovieRecoveryMapPose,
  points: readonly (readonly [number, number, number])[],
  pixels: readonly (readonly [number, number])[],
  intrinsic: readonly number[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraMapBudget,
  checkpoint: () => void,
): IAutoMovieRecoveryResectionRefinement.IResult {
  if (points.length !== pixels.length)
    throw new Error("camera-resection: paired points required");
  if (points.length < 6)
    throw new RecoverySolverRefusal(
      "missingEvidence",
      "camera-resection: at least six points required",
    );
  if ((2 * points.length + 6) * 6 > budget.maxLinearEntries)
    throw new RecoverySolverRefusal(
      "exhausted",
      "camera-resection: the pose step exceeds its linear entries",
    );
  function evaluate(
    pose: IAutoMovieRecoveryMapPose,
  ): IRefineRecoveryResectionEvaluateResult | null {
    const rows: number[][] = new Array<number[]>(2 * points.length),
      right: number[] = new Array<number>(2 * points.length);
    let cost: number = 0;
    for (let at: number = 0; at < points.length; at++) {
      const value: IAutoMovieRecoveryMapProjection | null =
        projectRecoveryMapPoint(pose, points[at]!, intrinsic);
      if (value === null) return null;
      const px = pixels[at]!;
      const r0: number = value.pixel[0] - px[0];
      const r1: number = value.pixel[1] - px[1];
      const norm: number = Math.hypot(r0, r1),
        hypotenuse: number = Math.hypot(1, norm / policy.lossScalePx),
        weight: number = 1 / Math.sqrt(hypotenuse);
      cost += norm * (norm / (hypotenuse + 1));
      const j0 = value.cameraJacobian[0]!;
      const j1 = value.cameraJacobian[1]!;
      const outAt: number = 2 * at;
      rows[outAt] = [
        j0[0]! * weight,
        j0[1]! * weight,
        j0[2]! * weight,
        j0[3]! * weight,
        j0[4]! * weight,
        j0[5]! * weight,
      ];
      right[outAt] = -r0 * weight;
      rows[outAt + 1] = [
        j1[0]! * weight,
        j1[1]! * weight,
        j1[2]! * weight,
        j1[3]! * weight,
        j1[4]! * weight,
        j1[5]! * weight,
      ];
      right[outAt + 1] = -r1 * weight;
    }
    return { cost, rows, right };
  }
  let pose: IAutoMovieRecoveryMapPose = {
    rotation: initial.rotation.slice(),
    translation: [...initial.translation],
  };
  let current: IRefineRecoveryResectionEvaluateResult | null = evaluate(pose);
  if (current === null)
    throw new RecoverySolverRefusal("seed", "camera-resection: initial nonpositive landmark depth");
  const initialCost: number = current.cost;
  let damping: number = 1e-3,
    iterations: number = 0,
    acceptedSteps: number = 0,
    minimumDesignRatio: number = Infinity;
  let termination: "gradient" | "step" | "cost" | "iteration-budget" =
    "iteration-budget";
  for (; iterations < budget.maxRefinementIterations; iterations++) {
    checkpoint();
    const solved: IAutoMovieRecoveryMapDesignFit = solveRecoveryMapDesign(
      current.rows,
      current.right,
      policy.minimumDesignSingularRatio,
      damping,
      budget,
    );
    minimumDesignRatio = Math.min(minimumDesignRatio, solved.designRatio);
    if (solved.gradient <= 1e-8) {
      termination = "gradient";
      break;
    }
    const trial: IAutoMovieRecoveryMapPose = stepRecoveryMapPose(
      pose,
      solved.step,
    );
    const measured: IRefineRecoveryResectionEvaluateResult | null =
      evaluate(trial);
    if (measured !== null && measured.cost < current.cost) {
      const decrease: number = current.cost - measured.cost;
      pose = trial;
      current = measured;
      acceptedSteps++;
      damping /= 3;
      const s = solved.step;
      if (Math.hypot(s[0]!, s[1]!, s[2]!, s[3]!, s[4]!, s[5]!) <= 1e-8) {
        termination = "step";
        iterations++;
        break;
      }
      if (decrease <= 1e-8 * Math.max(1, current.cost)) {
        termination = "cost";
        iterations++;
        break;
      }
    } else damping *= 10;
    if (damping <= 0)
      throw new RecoverySolverRefusal("stalled", "camera-resection: exhausted representable damping");
  }
  return {
    pose,
    converged: termination !== "iteration-budget",
    iterations,
    acceptedSteps,
    initialCost,
    finalCost: current.cost,
    minimumDesignRatio,
    termination,
  };
}

interface IRefineRecoveryResectionEvaluateResult {
  cost: number;
  rows: number[][];
  right: number[];
}
