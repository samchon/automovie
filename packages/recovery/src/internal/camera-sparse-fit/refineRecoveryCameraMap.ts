import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryFeasibleReportCapacity,
  IAutoMovieRecoveryMapEvaluation,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapJointResult,
  IAutoMovieRecoveryMapJointStep,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieResult,
} from "@automovie/interface";

import { createRecoveryMapTangent } from "../camera-calibration/createRecoveryMapTangent";
import {
  differentiateRecoveryMapTangent,
} from "../camera-calibration/differentiateRecoveryMapTangent";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { stepRecoveryMapPose } from "../camera-calibration/stepRecoveryMapPose";
import { stepRecoveryMapSeedPose } from "../camera-calibration/stepRecoveryMapSeedPose";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { refineRecoveryCameraMapFeasible } from "./refineRecoveryCameraMapFeasible";
import { solveRecoveryMapJointStep } from "./solveRecoveryMapJointStep";

/**
 * Refine registered cameras and landmarks in one gauge using their fixed
 * pixel observations.
 */
export function refineRecoveryCameraMap(
  initialPoses: readonly IAutoMovieRecoveryMapPose[],
  initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
  intrinsics: readonly (readonly number[])[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraMapBudget,
  checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
  charge: AutoMovieRecoveryBudgetCallback.Charge = (): undefined => undefined,
  feasible?: IAutoMovieRecoveryFeasibleJointOptions | undefined,
  reportCapacity?: IAutoMovieRecoveryFeasibleReportCapacity | undefined,
): IAutoMovieResult<IAutoMovieRecoveryMapJointResult, IAutoMovieRecoveryError, null> {
  if (feasible !== undefined)
    return refineRecoveryCameraMapFeasible(
      initialPoses,
      initialLandmarks,
      intrinsics,
      policy,
      budget,
      feasible,
      checkpoint,
      charge,
      reportCapacity,
    );
  if (
    initialPoses.length < 2 ||
    intrinsics.length !== initialPoses.length
  )
    throw new Error("camera-map: at least two calibrated cameras required");
  if (initialLandmarks.length < 6)
    throw new RecoverySolverRefusal(
      "missingEvidence",
      "camera-map: at least six landmarks required",
    );
  if (initialLandmarks.length > budget.maxTracks)
    throw new RecoverySolverRefusal(
      "exhausted",
      "camera-map: the landmarks exceed the track budget",
    );
  if (
    initialPoses[0]!.rotation.length !== 9 ||
    initialPoses[0]!.rotation.some(
      (value: number, at: number): boolean =>
        value !== (at === 0 || at === 4 || at === 8 ? 1 : 0),
    ) ||
    initialPoses[0]!.translation.some((value: number): boolean => value !== 0)
  )
    throw new Error("camera-map: identity first-camera gauge required");
  let poses: IAutoMovieRecoveryMapPose[] = initialPoses.map(
    (pose: IAutoMovieRecoveryMapPose): IAutoMovieRecoveryMapPose => ({
      rotation: pose.rotation.slice(),
      translation: [...pose.translation],
    }),
  );
  let landmarks: IAutoMovieRecoveryMapLandmark[] = initialLandmarks.map(
    (
      landmark: IAutoMovieRecoveryMapLandmark,
    ): IAutoMovieRecoveryMapLandmark => ({
      id: landmark.id,
      point: [...landmark.point],
      observations: landmark.observations.map(
        (
          observation: (typeof landmark.observations)[number],
        ): typeof observation => ({
          ...observation,
          pixel: [...observation.pixel],
        }),
      ),
    }),
  );
  const observationCount: number = landmarks.reduce(
    (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
      sum + landmark.observations.length,
    0,
  );
  const cameraWidth: number = 6 * poses.length - 7;
  const localEntries: number =
    Math.max(2 * observationCount, 2 * poses.length + 3) * (cameraWidth + 4);
  const reducedEntries: number =
    (2 * observationCount + 2 * cameraWidth) * cameraWidth;
  const sweepWork: number =
    4 * (2 * observationCount + landmarks.length) * cameraWidth * cameraWidth +
    4 * budget.maxSingularSweeps * cameraWidth * cameraWidth * cameraWidth +
    54 * budget.maxSingularSweeps * (observationCount + landmarks.length);
  if (
    observationCount > budget.maxObservations ||
    localEntries > budget.maxLinearEntries ||
    reducedEntries > budget.maxLinearEntries
  )
    throw new RecoverySolverRefusal("exhausted", "camera-map: joint observation budget exceeded");
  for (const landmark of landmarks) {
    const views: number[] = landmark.observations.map(
      (observation: (typeof landmark.observations)[number]): number =>
        observation.viewIndex,
    );
    if (
      views.length < 2 ||
      views.length > poses.length ||
      new Set(views).size !== views.length ||
      views.some((view: number): boolean => view < 0 || view >= poses.length)
    )
      throw new Error(
        "camera-map: distinct registered observations required per landmark",
      );
  }
  function evaluate(
    cameras: readonly IAutoMovieRecoveryMapPose[],
    points: readonly IAutoMovieRecoveryMapLandmark[],
  ): IAutoMovieRecoveryMapEvaluation | null {
    const tangent: [number, number, number][] | null =
      differentiateRecoveryMapTangent(
        cameras[1]!.translation,
        createRecoveryMapTangent(cameras[1]!.translation),
      );
    if (tangent === null)
      throw new RecoverySolverRefusal("nonfinite", "camera-map-chart: nonrepresentable seed differential");
    const blocks: IAutoMovieRecoveryMapJointBlock[] = [];
    let cost: number = 0,
      squared: number = 0;
    for (const landmark of points) {
      const block: (typeof blocks)[number] = {
        pointRows: [],
        cameraRows: [],
        right: [],
      };
      for (const observation of landmark.observations) {
        const view: number = observation.viewIndex;
        const projected: IAutoMovieRecoveryMapProjection | null =
          projectRecoveryMapPoint(
            cameras[view]!,
            landmark.point,
            intrinsics[view]!,
          );
        if (projected === null) return null;
        const r0: number = projected.pixel[0] - observation.pixel[0];
        const r1: number = projected.pixel[1] - observation.pixel[1];
        const norm: number = Math.hypot(r0, r1),
          hypotenuse: number = Math.hypot(1, norm / policy.lossScalePx),
          weight: number = 1 / Math.sqrt(hypotenuse);
        cost += norm * (norm / (hypotenuse + 1));
        squared += norm * norm;
        const t0 = tangent[0]!;
        const t1 = tangent[1]!;
        const start: number = view === 1 ? 0 : 5 + 6 * (view - 2);
        for (let axis: number = 0; axis < 2; axis++) {
          const row: number[] = new Array<number>(cameraWidth).fill(0),
            local: number[] = projected.cameraJacobian[axis]!;
          if (view === 1) {
            row[0] = local[0]! * weight;
            row[1] = local[1]! * weight;
            row[2] = local[2]! * weight;
            row[3] =
              (t0[0] * local[3]! + t0[1] * local[4]! + t0[2] * local[5]!) *
              weight;
            row[4] =
              (t1[0] * local[3]! + t1[1] * local[4]! + t1[2] * local[5]!) *
              weight;
          } else if (view >= 2) {
            for (let column: number = 0; column < 6; column++)
              row[start + column] = local[column]! * weight;
          }
          const ptJac: number[] = projected.pointJacobian[axis]!;
          block.cameraRows.push(row);
          block.pointRows.push([
            ptJac[0]! * weight,
            ptJac[1]! * weight,
            ptJac[2]! * weight,
          ]);
          block.right.push(-(axis === 0 ? r0 : r1) * weight);
        }
      }
      blocks.push(block);
    }
    return { cost, squared, blocks };
  }
  let charged: ReturnType<typeof charge> = charge(
    2 * observationCount * (cameraWidth + 4) + 512,
  );
  if (charged?.success === false) return charged;
  let current: IAutoMovieRecoveryMapEvaluation | null = evaluate(
    poses,
    landmarks,
  );
  if (current === null)
    throw new RecoverySolverRefusal("seed", "camera-map: nonpositive initial landmark depth");
  const initialCost: number = current.cost,
    initialSquaredError: number = current.squared;
  let damping: number = 1e-3,
    iterations: number = 0,
    acceptedSteps: number = 0,
    minimumCameraDesignRatio: number = Infinity,
    minimumPointDesignRatio: number = Infinity;
  let termination: IAutoMovieRecoveryMapJointResult["report"]["termination"] =
    "iteration-budget";
  for (; iterations < budget.maxRefinementIterations; iterations++) {
    const polled: ReturnType<typeof checkpoint> = checkpoint();
    if (polled?.success === false) return polled;
    charged = charge(sweepWork);
    if (charged?.success === false) return charged;
    const solution: IAutoMovieRecoveryMapJointStep = solveRecoveryMapJointStep(
      current.blocks,
      policy.minimumDesignSingularRatio,
      damping,
      budget,
    );
    minimumCameraDesignRatio = Math.min(
      minimumCameraDesignRatio,
      solution.cameraDesignRatio,
    );
    minimumPointDesignRatio = Math.min(
      minimumPointDesignRatio,
      solution.minimumPointDesignRatio,
    );
    if (solution.gradient <= 1e-8) {
      termination = "gradient";
      break;
    }
    charged = charge(256);
    if (charged?.success === false) return charged;
    const trialPoses: IAutoMovieRecoveryMapPose[] =
      new Array<IAutoMovieRecoveryMapPose>(poses.length);
    trialPoses[0] = poses[0]!;
    trialPoses[1] = stepRecoveryMapSeedPose(
      poses[1]!,
      createRecoveryMapTangent(poses[1]!.translation),
      solution.cameraStep.slice(0, 5),
    );
    const poseStepScratch: number[] = [0, 0, 0, 0, 0, 0];
    for (let at: number = 0; at + 2 < poses.length; at++) {
      const off: number = 5 + 6 * at;
      poseStepScratch[0] = solution.cameraStep[off]!;
      poseStepScratch[1] = solution.cameraStep[off + 1]!;
      poseStepScratch[2] = solution.cameraStep[off + 2]!;
      poseStepScratch[3] = solution.cameraStep[off + 3]!;
      poseStepScratch[4] = solution.cameraStep[off + 4]!;
      poseStepScratch[5] = solution.cameraStep[off + 5]!;
      trialPoses[at + 2] = stepRecoveryMapPose(poses[at + 2]!, poseStepScratch);
    }
    const trialPoints: IAutoMovieRecoveryMapLandmark[] =
      new Array<IAutoMovieRecoveryMapLandmark>(landmarks.length);
    for (let at: number = 0; at < landmarks.length; at++) {
      const landmark: IAutoMovieRecoveryMapLandmark = landmarks[at]!;
      const dp: [number, number, number] = solution.pointSteps[at]!;
      trialPoints[at] = {
        ...landmark,
        point: [
          landmark.point[0] + dp[0],
          landmark.point[1] + dp[1],
          landmark.point[2] + dp[2],
        ],
      };
    }
    charged = charge(512);
    if (charged?.success === false) return charged;
    const trial: IAutoMovieRecoveryMapEvaluation | null = evaluate(
      trialPoses,
      trialPoints,
    );
    if (trial !== null && trial.cost < current.cost) {
      const decrease: number = current.cost - trial.cost;
      poses = trialPoses;
      landmarks = trialPoints;
      current = trial;
      acceptedSteps++;
      damping /= 3;
      let maximumStep: number = 0;
      for (let k: number = 0; k < solution.cameraStep.length; k++)
        maximumStep = Math.hypot(maximumStep, solution.cameraStep[k]!);
      for (let k: number = 0; k < solution.pointSteps.length; k++) {
        const pt: [number, number, number] = solution.pointSteps[k]!;
        const pNorm: number = Math.hypot(pt[0], pt[1], pt[2]);
        if (pNorm > maximumStep) maximumStep = pNorm;
      }
      if (maximumStep <= 1e-8) {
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
    if (damping <= 0) throw new RecoverySolverRefusal("stalled", "camera-map: exhausted joint damping");
  }
  const value: IAutoMovieRecoveryMapJointResult = {
    poses,
    landmarks,
    report: {
      converged: termination !== "iteration-budget",
      termination,
      iterations,
      acceptedSteps,
      observationCount,
      initialCost,
      finalCost: current.cost,
      initialSquaredError,
      finalSquaredError: current.squared,
      minimumCameraDesignRatio,
      minimumPointDesignRatio,
    },
  };
  return { success: true, value };
}
