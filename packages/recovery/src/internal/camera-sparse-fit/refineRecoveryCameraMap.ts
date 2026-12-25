import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieRecoveryMapCameraFreedom,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapJointBlock,
  IAutoMovieRecoveryMapJointResult,
  IAutoMovieRecoveryMapJointStep,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryMapState,
  IAutoMovieRecoveryScenePointEvaluation,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IRecoveryMapCameraBlock } from "../camera-calibration/IRecoveryMapCameraBlock";
import { differentiateRecoveryMapCameras } from "../camera-calibration/differentiateRecoveryMapCameras";
import { isRecoveryMapIdentityGauge } from "../camera-calibration/isRecoveryMapIdentityGauge";
import { layoutRecoveryMapCameras } from "../camera-calibration/layoutRecoveryMapCameras";
import { moveRecoveryMapCameras } from "../camera-calibration/moveRecoveryMapCameras";
import { projectRecoveryMapCameraRow } from "../camera-calibration/projectRecoveryMapCameraRow";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { evaluateRecoveryScenePoint } from "../camera-scene/evaluateRecoveryScenePoint";
import type { IRecoveryLimitedOutcome } from "../least-squares/IRecoveryLimitedOutcome";
import type { IRecoveryLimitedProblem } from "../least-squares/IRecoveryLimitedProblem";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { centerRecoveryBarrier } from "../least-squares/centerRecoveryBarrier";
import { refineRecoveryWithinLimits } from "../least-squares/refineRecoveryWithinLimits";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryMapEvaluation } from "./IRecoveryMapEvaluation";
import type { IRecoveryMapJointModel } from "./IRecoveryMapJointModel";
import type { IRecoveryPixelLoss } from "./IRecoveryPixelLoss";
import { factorRecoveryMapJointStep } from "./factorRecoveryMapJointStep";
import { measureRecoveryPixelLoss } from "./measureRecoveryPixelLoss";
import { refuseRecoveryMapStorage } from "./refuseRecoveryMapStorage";

/**
 * Refine registered cameras and landmarks in one gauge using their fixed
 * pixel observations.
 *
 * The number of landmarks is free. A map needs as many pixel coordinates as
 * unknowns, and the rank of its design refuses what they leave unseen.
 *
 * @param withinPixelLimit Keep every observation within the error of the policy
 *   instead of leaving outliers to the soft loss. A start outside the limit is
 *   refined without it first. From the first map within the limit on, every
 *   landmark that the policy accepts stays accepted. Without such a map the
 *   closest one is the result.
 * @param freedoms What of each camera is unknown. Without them the first camera
 *   is the frame of the map and the second keeps its distance from it.
 */
export function refineRecoveryCameraMap(
  initialPoses: readonly IAutoMovieRecoveryMapPose[],
  initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
  intrinsics: readonly (readonly number[])[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraMapBudget,
  checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
  withinPixelLimit: boolean = false,
  freedoms?: readonly AutoMovieRecoveryMapCameraFreedom[] | undefined,
): IAutoMovieResult<IAutoMovieRecoveryMapJointResult, IAutoMovieRecoveryError, null> {
  const layout: IRecoveryMapCameraBlock[] = layoutRecoveryMapCameras(
    initialPoses.length,
    freedoms,
  );
  if (initialPoses.length < 2 || intrinsics.length !== initialPoses.length)
    throw new Error("camera-map: at least two calibrated cameras required");
  if (initialLandmarks.length > budget.maxTracks)
    throw new RecoverySolverRefusal(
      "exhausted",
      "camera-map: the landmarks exceed the track budget",
    );
  // The kept distance is measured from the origin, so a camera must stand there.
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
      (
        landmark: IAutoMovieRecoveryMapLandmark,
      ): IAutoMovieRecoveryMapLandmark => ({
        id: landmark.id,
        point: [...landmark.point],
        observations: landmark.observations.map(
          (
            observation: IAutoMovieRecoveryMapObservation,
          ): IAutoMovieRecoveryMapObservation => ({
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
  if (
    initial.landmarks.length < 1 ||
    2 * observationCount < cameraWidth + 3 * initial.landmarks.length
  )
    throw new RecoverySolverRefusal(
      "missingEvidence",
      "camera-map: fewer pixel coordinates than unknowns of the map",
    );
  if (observationCount > budget.maxObservations)
    throw new RecoverySolverRefusal("exhausted", "camera-map: joint observation budget exceeded");
  const oversized: ReturnType<typeof refuseRecoveryMapStorage> = refuseRecoveryMapStorage(
    {
      cameras: layout.length,
      landmarks: initial.landmarks.length,
      observations: observationCount,
      unknowns: cameraWidth,
    },
    budget,
  );
  if (oversized !== undefined) return oversized;
  function evaluate(
    state: IAutoMovieRecoveryMapState,
    limitPx: number,
    weight: number,
    bend: number,
  ): IRecoveryMapEvaluation | null {
    const tangents: ([number, number, number][] | null)[] =
      differentiateRecoveryMapCameras(layout, state.poses);
    const blocks: IAutoMovieRecoveryMapJointBlock[] = [];
    let cost: number = 0,
      objective: number = 0,
      squared: number = 0,
      worst: number = 0;
    for (const landmark of state.landmarks) {
      const block: IAutoMovieRecoveryMapJointBlock = {
        pointRows: [],
        cameraRows: [],
        right: [],
      };
      for (const observation of landmark.observations) {
        const view: number = observation.viewIndex;
        const projected: IAutoMovieRecoveryMapProjection | null =
          projectRecoveryMapPoint(
            state.poses[view]!,
            landmark.point,
            intrinsics[view]!,
          );
        if (projected === null) return null;
        const residual: number[] = [
          projected.pixel[0] - observation.pixel[0],
          projected.pixel[1] - observation.pixel[1],
        ];
        const norm: number = Math.hypot(residual[0]!, residual[1]!);
        if (norm >= limitPx) return null;
        const loss: IRecoveryPixelLoss = measureRecoveryPixelLoss(
          residual[0]!,
          residual[1]!,
          policy.lossScalePx,
          limitPx,
          weight,
          bend,
        );
        cost += loss.cost;
        objective += loss.objective;
        squared += norm * norm;
        worst = Math.max(worst, norm);
        const camera: IRecoveryMapCameraBlock = layout[view]!;
        const local: number[][] = projected.cameraJacobian.map(
          (axis: number[]): number[] =>
            projectRecoveryMapCameraRow(camera, tangents[view]!, axis),
        );
        for (let axis: number = 0; axis < 2; axis++) {
          const [x, y]: readonly [number, number] = loss.root[axis]!;
          const row: number[] = new Array<number>(cameraWidth).fill(0);
          for (let column: number = 0; column < camera.size; column++)
            row[camera.offset +
              column] =
              local[0]![column]! * x + local[1]![column]! * y;
          block.cameraRows.push(row);
          block.pointRows.push(
            projected.pointJacobian[0]!.map((
              value: number,
              column: number,
            ): number =>
              value * x + projected.pointJacobian[1]![column]! * y),
          );
          block.right.push(loss.right[axis]!);
        }
      }
      blocks.push(block);
    }
    return { cost, objective, squared, worst, blocks };
  }
  const measured: IRecoveryMapEvaluation | null = evaluate(
    initial,
    Infinity,
    0,
    0,
  );
  if (measured === null)
    throw new RecoverySolverRefusal("seed", "camera-map: nonpositive initial landmark depth");
  let minimumCameraDesignRatio: number = Infinity,
    minimumPointDesignRatio: number = Infinity;
  type Interruption = Extract<ReturnType<typeof checkpoint>, { success: false }>;
  function qualify({ blocks }: IRecoveryMapEvaluation): IRecoveryMapJointModel {
    const model: IRecoveryMapJointModel =
      factorRecoveryMapJointStep(
        blocks,
        policy.minimumDesignSingularRatio,
        budget,
      );
    minimumCameraDesignRatio =
      Math.min(minimumCameraDesignRatio, model.cameraDesignRatio);
    minimumPointDesignRatio =
      Math.min(minimumPointDesignRatio, model.minimumPointDesignRatio);
    return model;
  }
  type Outcome = IRecoveryLimitedOutcome<IAutoMovieRecoveryMapState, IRecoveryMapEvaluation, Interruption>;
  type Problem = IRecoveryLimitedProblem<
    IAutoMovieRecoveryMapState,
    IRecoveryMapEvaluation,
    IAutoMovieRecoveryMapJointStep,
    Interruption
  >;
  function within(ceilingPx: number, holds?: (state: IAutoMovieRecoveryMapState) => boolean): Problem {
    return {
      limits: ceilingPx < Infinity ? observationCount : 0,
      evaluate: (
        state: IAutoMovieRecoveryMapState,
        weight: number,
        bend: number,
      ): IRecoveryMapEvaluation | null =>
        holds?.(state) === false ? null : evaluate(state, ceilingPx, weight, bend),
      // The barrier outweighs the pixels near the limit, so only their own rows measure the rank.
      factor: (
        _: IAutoMovieRecoveryMapState,
        evaluation: IRecoveryMapEvaluation,
      ): IRecoveryMapJointModel =>
        ceilingPx < Infinity ? factorRecoveryMapJointStep(evaluation.blocks, 0, budget) : qualify(evaluation),
      move: (
        state: IAutoMovieRecoveryMapState,
        step: IAutoMovieRecoveryMapJointStep,
      ): IAutoMovieRecoveryMapState => ({
        poses: moveRecoveryMapCameras(layout, state.poses, step.cameraStep),
        landmarks: state.landmarks.map(
          (
            landmark: IAutoMovieRecoveryMapLandmark,
            at: number,
          ): IAutoMovieRecoveryMapLandmark => {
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
      poll: (): Interruption | undefined => {
        const polled: ReturnType<typeof checkpoint> = checkpoint();
        return polled?.success === false ? polled : undefined;
      },
    };
  }
  function refine(
    from: IAutoMovieRecoveryMapState,
    ceilingPx: number,
    maxIterations: number,
    holds?: (state: IAutoMovieRecoveryMapState) => boolean,
  ): Outcome | null {
    return refineRecoveryWithinLimits(
      from,
      within(ceilingPx, holds),
      // A cost of a hundred-millionth of one error at the limit moves no point.
      RECOVERY_LEAST_SQUARES_RULES.cost * policy.maximumReprojectionErrorPx ** 2,
      maxIterations,
      RECOVERY_LEAST_SQUARES_RULES,
    );
  }
  function join(before: Outcome, after: Outcome): Outcome {
    return {
      ...after,
      iterations: before.iterations + after.iterations,
      acceptedSteps: before.acceptedSteps + after.acceptedSteps,
    };
  }
  /** Lower the largest error to the limit, by holding all errors below one that shrinks with it. */
  function enter(from: Outcome): Outcome {
    let at: Outcome = from;
    while (at.interruption === null && at.evaluation.worst >= limitPx) {
      const { worst } = at.evaluation;
      // A tenth of room puts every error strictly inside the barrier.
      const ceiling: number = worst * 1.1;
      const weight: number = ceiling * ceiling;
      const measured: IRecoveryMapEvaluation = evaluate(
        at.state,
        ceiling,
        weight,
        weight,
      )!;
      at = join(at, {
        ...centerRecoveryBarrier(
          at.state,
          measured,
          within(ceiling),
          weight,
          budget.maxRefinementIterations - at.iterations,
          RECOVERY_LEAST_SQUARES_RULES,
        ),
        gap: 0,
      });
      // The errors are balanced against each other, and no smaller ceiling exists.
      // Such a round lowers even an error of 100 px by less than a hundredth of a pixel.
      if (at.evaluation.worst > worst * (1 - 1e-4)) break;
    }
    return at;
  }
  /** Whether the depth, the error and the parallax of a landmark satisfy the policy. */
  function admits(
    { point, observations }: IAutoMovieRecoveryMapLandmark,
    { poses }: IAutoMovieRecoveryMapState,
  ): boolean {
    const { accepted, acuteParallaxRadians }: IAutoMovieRecoveryScenePointEvaluation =
      evaluateRecoveryScenePoint(point, observations, poses, charts, policy);
    return accepted && acuteParallaxRadians! >= policy.minimumPointParallaxRadians;
  }
  /** Tell whether every landmark that a state admits is admitted still, so a map of accepted points stays one. */
  function holdPoints(from: IAutoMovieRecoveryMapState): (state: IAutoMovieRecoveryMapState) => boolean {
    const held: readonly boolean[] = from.landmarks.map((landmark): boolean => admits(landmark, from));
    return (state): boolean =>
      state.landmarks.every((landmark, at): boolean => !held[at] || admits(landmark, state));
  }
  const charts: Parameters<typeof evaluateRecoveryScenePoint>[3] = intrinsics.map((matrix) => ({ matrix: [...matrix] }));
  const limitPx: number = policy.maximumReprojectionErrorPx;
  // Whether no map was found that keeps every observation within the limit.
  let outside: boolean = false;
  let fit: Outcome = {
    state: initial,
    evaluation: measured,
    termination: "gradient",
    iterations: 0,
    acceptedSteps: 0,
    interruption: null,
    gap: 0,
  };
  if (!withinPixelLimit || measured.worst >= limitPx)
    fit = refine(initial, Infinity, budget.maxRefinementIterations)!;
  if (withinPixelLimit && fit.interruption === null) {
    const soft: Outcome = fit;
    qualify(evaluate(soft.state, Infinity, 0, 0)!);
    const inside: Outcome = enter(soft);
    outside = inside.interruption === null && inside.evaluation.worst >= limitPx;
    fit = inside.interruption === null && !outside
      ? join(inside, refine(inside.state, limitPx, budget.maxRefinementIterations - inside.iterations, holdPoints(inside.state))!)
      : inside;
    if (fit.interruption === null)
      qualify(evaluate(fit.state, Infinity, 0, 0)!);
  }
  if (fit.interruption !== null) return fit.interruption;
  // A fit without an interruption was not interrupted, which the type does not say.
  const ended: Exclude<Outcome["termination"], "interrupted"> =
    fit.termination === "interrupted" ? "stalled" : fit.termination;
  const termination: IAutoMovieRecoveryMapJointResult["report"]["termination"] =
    outside && fit.iterations < budget.maxRefinementIterations ? "pixel-limit"
      : outside ? "iteration-budget" : ended;
  const converged: boolean = termination === "gradient" || termination === "step" ||
    termination === "cost";
  const value: IAutoMovieRecoveryMapJointResult = {
    poses: fit.state.poses,
    landmarks: fit.state.landmarks,
    report: {
      converged,
      termination,
      iterations: fit.iterations,
      acceptedSteps: fit.acceptedSteps,
      observationCount,
      initialCost: measured.objective,
      finalCost: fit.evaluation.objective,
      initialSquaredError: measured.squared,
      finalSquaredError: fit.evaluation.squared,
      minimumCameraDesignRatio,
      minimumPointDesignRatio,
      ...(withinPixelLimit
        ? { pixelLimit: { gapPx2: converged ? fit.gap : null, minimumSlackPx: limitPx - fit.evaluation.worst } }
        : {}),
    },
  };
  return { success: true, value };
}
