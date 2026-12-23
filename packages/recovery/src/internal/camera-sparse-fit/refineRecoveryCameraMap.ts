import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieRecoveryMapCameraFreedom,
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
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryMapState,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRecoveryMapCameraBlock } from "../camera-calibration/IRecoveryMapCameraBlock";
import { differentiateRecoveryMapCameras } from "../camera-calibration/differentiateRecoveryMapCameras";
import { isRecoveryMapIdentityGauge } from "../camera-calibration/isRecoveryMapIdentityGauge";
import { layoutRecoveryMapCameras } from "../camera-calibration/layoutRecoveryMapCameras";
import { moveRecoveryMapCameras } from "../camera-calibration/moveRecoveryMapCameras";
import { projectRecoveryMapCameraRow } from "../camera-calibration/projectRecoveryMapCameraRow";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import type { IRecoveryLeastSquaresFit } from "../least-squares/IRecoveryLeastSquaresFit";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import { refineRecoveryLeastSquares } from "../least-squares/refineRecoveryLeastSquares";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryMapJointModel } from "./IRecoveryMapJointModel";
import { factorRecoveryMapJointStep } from "./factorRecoveryMapJointStep";
import { refineRecoveryCameraMapFeasible } from "./refineRecoveryCameraMapFeasible";

/**
 * Refine registered cameras and landmarks in one gauge using their fixed
 * pixel observations.
 *
 * The number of landmarks is free. A map needs as many pixel coordinates as
 * unknowns, and the rank of its design refuses what they leave unseen.
 *
 * @param freedoms What of each camera is unknown. Without them the first camera
 *   is the frame of the map and the second keeps the unit distance from it.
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
  freedoms?: readonly AutoMovieRecoveryMapCameraFreedom[] | undefined,
): IAutoMovieResult<IAutoMovieRecoveryMapJointResult, IAutoMovieRecoveryError, null> {
  if (feasible !== undefined && freedoms !== undefined)
    throw new Error("camera-map: hard pixel limits require the default gauge");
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
  const layout: IRecoveryMapCameraBlock[] = layoutRecoveryMapCameras(initialPoses.length, freedoms);
  if (initialPoses.length < 2 || intrinsics.length !== initialPoses.length)
    throw new Error("camera-map: at least two calibrated cameras required");
  if (initialLandmarks.length > budget.maxTracks)
    throw new RecoverySolverRefusal(
      "exhausted",
      "camera-map: the landmarks exceed the track budget",
    );
  // A unit distance is measured from the origin, so a camera must stand there.
  if (
    layout.some((block: IRecoveryMapCameraBlock): boolean => block.freedom === "direction") &&
    !layout.some(
      (block: IRecoveryMapCameraBlock, view: number): boolean =>
        block.freedom === "fixed" && isRecoveryMapIdentityGauge(initialPoses[view]!),
    )
  )
    throw new Error("camera-map: identity first-camera gauge required");
  const initial: IAutoMovieRecoveryMapState = {
    poses: initialPoses.map(
      (pose: IAutoMovieRecoveryMapPose): IAutoMovieRecoveryMapPose => ({
        rotation: pose.rotation.slice(),
        translation: [...pose.translation],
      }),
    ),
    landmarks: initialLandmarks.map(
      (landmark: IAutoMovieRecoveryMapLandmark): IAutoMovieRecoveryMapLandmark => ({
        id: landmark.id,
        point: [...landmark.point],
        observations: landmark.observations.map(
          (observation: IAutoMovieRecoveryMapObservation): IAutoMovieRecoveryMapObservation => ({
            ...observation,
            pixel: [...observation.pixel],
          }),
        ),
      }),
    ),
  };
  for (const landmark of initial.landmarks) {
    const views: number[] = landmark.observations.map(
      (observation: IAutoMovieRecoveryMapObservation): number => observation.viewIndex,
    );
    if (
      views.length < 2 ||
      views.length > layout.length ||
      new Set(views).size !== views.length ||
      views.some((view: number): boolean => view < 0 || view >= layout.length)
    )
      throw new Error(
        "camera-map: distinct registered observations required per landmark",
      );
  }
  const observationCount: number = initial.landmarks.reduce(
    (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
      sum + landmark.observations.length,
    0,
  );
  const cameraWidth: number = layout.reduce(
    (sum: number, block: IRecoveryMapCameraBlock): number => sum + block.size,
    0,
  );
  if (initial.landmarks.length < 1 || 2 * observationCount < cameraWidth + 3 * initial.landmarks.length)
    throw new RecoverySolverRefusal(
      "missingEvidence",
      "camera-map: fewer pixel coordinates than unknowns of the map",
    );
  const localEntries: number =
    Math.max(2 * observationCount, 2 * layout.length + 3) * (cameraWidth + 4);
  const reducedEntries: number =
    (2 * observationCount + 2 * cameraWidth) * cameraWidth;
  const sweepWork: number =
    4 * (2 * observationCount + initial.landmarks.length) * cameraWidth * cameraWidth +
    4 * budget.maxSingularSweeps * cameraWidth * cameraWidth * cameraWidth +
    54 * budget.maxSingularSweeps * (observationCount + initial.landmarks.length);
  if (
    observationCount > budget.maxObservations ||
    localEntries > budget.maxLinearEntries ||
    reducedEntries > budget.maxLinearEntries
  )
    throw new RecoverySolverRefusal("exhausted", "camera-map: joint observation budget exceeded");
  function evaluate(state: IAutoMovieRecoveryMapState): IAutoMovieRecoveryMapEvaluation | null {
    const tangents: ([number, number, number][] | null)[] =
      differentiateRecoveryMapCameras(layout, state.poses);
    const blocks: IAutoMovieRecoveryMapJointBlock[] = [];
    let cost: number = 0,
      squared: number = 0;
    for (const landmark of state.landmarks) {
      const block: IAutoMovieRecoveryMapJointBlock = {
        pointRows: [],
        cameraRows: [],
        right: [],
      };
      for (const observation of landmark.observations) {
        const view: number = observation.viewIndex;
        const projected: IAutoMovieRecoveryMapProjection | null =
          projectRecoveryMapPoint(state.poses[view]!, landmark.point, intrinsics[view]!);
        if (projected === null) return null;
        const residual: number[] = [
          projected.pixel[0] - observation.pixel[0],
          projected.pixel[1] - observation.pixel[1],
        ];
        const norm: number = Math.hypot(residual[0]!, residual[1]!);
        const loss: ReturnType<typeof measureRecoverySoftLoss> =
          measureRecoverySoftLoss(norm, policy.lossScalePx);
        cost += loss.cost;
        squared += norm * norm;
        const camera: IRecoveryMapCameraBlock = layout[view]!;
        for (let axis: number = 0; axis < 2; axis++) {
          const row: number[] = new Array<number>(cameraWidth).fill(0);
          const local: number[] =
            projectRecoveryMapCameraRow(camera, tangents[view]!, projected.cameraJacobian[axis]!);
          for (let column: number = 0; column < camera.size; column++)
            row[camera.offset + column] = local[column]! * loss.weight;
          block.cameraRows.push(row);
          block.pointRows.push(
            projected.pointJacobian[axis]!.map((value: number): number => value * loss.weight),
          );
          block.right.push(-residual[axis]! * loss.weight);
        }
      }
      blocks.push(block);
    }
    return { cost, squared, blocks };
  }
  const charged: ReturnType<typeof charge> = charge(
    2 * observationCount * (cameraWidth + 4) + 512,
  );
  if (charged?.success === false) return charged;
  const measured: IAutoMovieRecoveryMapEvaluation | null = evaluate(initial);
  if (measured === null)
    throw new RecoverySolverRefusal("seed", "camera-map: nonpositive initial landmark depth");
  let minimumCameraDesignRatio: number = Infinity,
    minimumPointDesignRatio: number = Infinity;
  type Interruption = Extract<ReturnType<typeof checkpoint> | ReturnType<typeof charge>, { success: false }>;
  const fit: IRecoveryLeastSquaresFit<IAutoMovieRecoveryMapState, IAutoMovieRecoveryMapEvaluation, Interruption> =
    refineRecoveryLeastSquares(
      initial,
      measured,
      {
        evaluate,
        factor: (_: IAutoMovieRecoveryMapState, { blocks }: IAutoMovieRecoveryMapEvaluation): IRecoveryMapJointModel => {
          const model: IRecoveryMapJointModel =
            factorRecoveryMapJointStep(blocks, policy.minimumDesignSingularRatio, budget);
          minimumCameraDesignRatio = Math.min(minimumCameraDesignRatio, model.cameraDesignRatio);
          minimumPointDesignRatio = Math.min(minimumPointDesignRatio, model.minimumPointDesignRatio);
          return model;
        },
        move: (state: IAutoMovieRecoveryMapState, step: IAutoMovieRecoveryMapJointStep): IAutoMovieRecoveryMapState => ({
          poses: moveRecoveryMapCameras(layout, state.poses, step.cameraStep),
          landmarks: state.landmarks.map(
            (landmark: IAutoMovieRecoveryMapLandmark, at: number): IAutoMovieRecoveryMapLandmark => {
              const change: [number, number, number] = step.pointSteps[at]!;
              return {
                ...landmark,
                point: [
                  landmark.point[0] + change[0],
                  landmark.point[1] + change[1],
                  landmark.point[2] + change[2],
                ],
              };
            },
          ),
        }),
        poll: (stage: "model" | "trial"): Interruption | undefined => {
          if (stage === "model") {
            const polled: ReturnType<typeof checkpoint> = checkpoint();
            if (polled?.success === false) return polled;
          }
          const spent: ReturnType<typeof charge> = charge(stage === "model" ? sweepWork : 768);
          return spent?.success === false ? spent : undefined;
        },
      },
      budget.maxRefinementIterations,
      RECOVERY_LEAST_SQUARES_RULES,
    );
  if (fit.interruption !== null) return fit.interruption;
  const { termination } = fit;
  if (termination === "stalled" || termination === "nonfinite" || termination === "interrupted")
    throw new RecoverySolverRefusal(
      termination === "nonfinite" ? "nonfinite" : "stalled",
      "camera-map: no damped step decreases the pixel objective",
    );
  const value: IAutoMovieRecoveryMapJointResult = {
    poses: fit.state.poses,
    landmarks: fit.state.landmarks,
    report: {
      converged: termination !== "iteration-budget",
      termination,
      iterations: fit.iterations,
      acceptedSteps: fit.acceptedSteps,
      observationCount,
      initialCost: measured.cost,
      finalCost: fit.evaluation.cost,
      initialSquaredError: measured.squared,
      finalSquaredError: fit.evaluation.squared,
      minimumCameraDesignRatio,
      minimumPointDesignRatio,
    },
  };
  return { success: true, value };
}
