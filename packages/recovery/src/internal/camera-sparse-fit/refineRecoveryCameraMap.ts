import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  AutoMovieRecoveryMapCameraFreedom,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapJointResult,
  IAutoMovieRecoveryMapJointStep,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryMapProjection,
  IAutoMovieRecoveryMapState,
  IAutoMovieRecoveryScenePointEvaluation,
} from "../contracts";

import type { IRecoveryMapCameraBlock } from "../camera-calibration/IRecoveryMapCameraBlock";
import { differentiateRecoveryMapCameras } from "../camera-calibration/differentiateRecoveryMapCameras";
import { isRecoveryMapIdentityGauge } from "../camera-calibration/isRecoveryMapIdentityGauge";
import { layoutRecoveryMapCameras } from "../camera-calibration/layoutRecoveryMapCameras";
import { moveRecoveryMapCameras } from "../camera-calibration/moveRecoveryMapCameras";
import { projectRecoveryMapCameraRow } from "../camera-calibration/projectRecoveryMapCameraRow";
import { projectRecoveryMapPixel } from "../camera-calibration/projectRecoveryMapPixel";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { evaluateRecoveryScenePoint } from "../camera-scene/evaluateRecoveryScenePoint";
import type { IRecoveryLimitedOutcome } from "../least-squares/IRecoveryLimitedOutcome";
import type { IRecoveryLimitedProblem } from "../least-squares/IRecoveryLimitedProblem";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import { centerRecoveryBarrier } from "../least-squares/centerRecoveryBarrier";
import { log1pRecovery } from "../least-squares/log1pRecovery";
import { measureRecoverySoftLoss } from "../least-squares/measureRecoverySoftLoss";
import { refineRecoveryWithinLimits } from "../least-squares/refineRecoveryWithinLimits";
import { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import type { IRecoveryMapEvaluation } from "./IRecoveryMapEvaluation";
import type { IRecoveryMapJointModel } from "./IRecoveryMapJointModel";
import type { IRecoveryMapSparseBlock } from "./IRecoveryMapSparseBlock";
import type { IRecoveryPixelLoss } from "./IRecoveryPixelLoss";
import { factorRecoveryMapSparseJointStep } from "./factorRecoveryMapSparseJointStep";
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
  const pixelScratch: AutoMovieVector2Tuple = [0, 0];

  /** Cost-only evaluation: avoids Jacobian & block allocation on rejected LM trials. */
  function evaluate(
    state: IAutoMovieRecoveryMapState,
    limitPx: number,
    weight: number,
    bend: number,
  ): IRecoveryMapEvaluation | null {
    let cost: number = 0;
    let objective: number = 0;
    let squared: number = 0;
    let worst: number = 0;
    const lossScalePx: number = policy.lossScalePx;
    for (const landmark of state.landmarks) {
      for (const observation of landmark.observations) {
        const view: number = observation.viewIndex;
        if (
          !projectRecoveryMapPixel(
            state.poses[view]!,
            landmark.point,
            intrinsics[view]!,
            pixelScratch,
          )
        )
          return null;
        const rx: number = pixelScratch[0] - observation.pixel[0];
        const ry: number = pixelScratch[1] - observation.pixel[1];
        const norm: number = AutoMovieGeometryMath.hypot(rx, ry);
        if (norm >= limitPx) return null;
        const soft = measureRecoverySoftLoss(norm, lossScalePx);
        const ratio: number = norm / limitPx;
        cost += soft.cost - weight * log1pRecovery(-ratio * ratio);
        objective += soft.cost;
        squared += norm * norm;
        if (norm > worst) worst = norm;
      }
    }
    return { cost, objective, squared, worst, limitPx, weight, bend };
  }

  /** Assemble sparse per-landmark camera/point Jacobian blocks only for accepted states. */
  function assembleSparseBlocks(
    state: IAutoMovieRecoveryMapState,
    limitPx: number,
    weight: number,
    bend: number,
  ): IRecoveryMapSparseBlock[] {
    const tangents: ([number, number, number][] | null)[] =
      differentiateRecoveryMapCameras(layout, state.poses);
    const blocks: IRecoveryMapSparseBlock[] = new Array<IRecoveryMapSparseBlock>(
      state.landmarks.length,
    );
    for (let lIdx: number = 0; lIdx < state.landmarks.length; lIdx++) {
      const landmark: IAutoMovieRecoveryMapLandmark = state.landmarks[lIdx]!;
      const obsCount: number = landmark.observations.length;
      const pointRows: Float64Array = new Float64Array(obsCount * 6);
      const cameraOffsets: Int32Array = new Int32Array(obsCount);
      const cameraSizes: Int32Array = new Int32Array(obsCount);
      const cameraValueStarts: Int32Array = new Int32Array(obsCount);
      const right: Float64Array = new Float64Array(obsCount * 2);
      let totalCamValues: number = 0;
      for (let o: number = 0; o < obsCount; o++) {
        const cam: IRecoveryMapCameraBlock =
          layout[landmark.observations[o]!.viewIndex]!;
        cameraOffsets[o] = cam.offset;
        cameraSizes[o] = cam.size;
        cameraValueStarts[o] = totalCamValues;
        totalCamValues += cam.size * 2;
      }
      const cameraValues: Float64Array = new Float64Array(totalCamValues);

      for (let o: number = 0; o < obsCount; o++) {
        const observation: IAutoMovieRecoveryMapObservation =
          landmark.observations[o]!;
        const view: number = observation.viewIndex;
        const projected: IAutoMovieRecoveryMapProjection =
          projectRecoveryMapPoint(
            state.poses[view]!,
            landmark.point,
            intrinsics[view]!,
          )!;
        const rx: number = projected.pixel[0] - observation.pixel[0];
        const ry: number = projected.pixel[1] - observation.pixel[1];
        const loss: IRecoveryPixelLoss = measureRecoveryPixelLoss(
          rx,
          ry,
          policy.lossScalePx,
          limitPx,
          weight,
          bend,
        );
        const camera: IRecoveryMapCameraBlock = layout[view]!;
        const camSize: number = camera.size;
        const valStart: number = cameraValueStarts[o]!;
        const local0: number[] =
          camSize > 0
            ? projectRecoveryMapCameraRow(
                camera,
                tangents[view]!,
                projected.cameraJacobian[0]!,
              )
            : [];
        const local1: number[] =
          camSize > 0
            ? projectRecoveryMapCameraRow(
                camera,
                tangents[view]!,
                projected.cameraJacobian[1]!,
              )
            : [];
        const pj0: readonly number[] = projected.pointJacobian[0]!;
        const pj1: readonly number[] = projected.pointJacobian[1]!;
        for (let axis: number = 0; axis < 2; axis++) {
          const [x, y]: readonly [number, number] = loss.root[axis]!;
          const pOff: number = (o * 2 + axis) * 3;
          pointRows[pOff] = pj0[0]! * x + pj1[0]! * y;
          pointRows[pOff + 1] = pj0[1]! * x + pj1[1]! * y;
          pointRows[pOff + 2] = pj0[2]! * x + pj1[2]! * y;
          if (camSize > 0) {
            const cOff: number = valStart + axis * camSize;
            for (let column: number = 0; column < camSize; column++)
              cameraValues[cOff + column] =
                local0[column]! * x + local1[column]! * y;
          }
          right[o * 2 + axis] = loss.right[axis]!;
        }
      }
      blocks[lIdx] = {
        observationCount: obsCount,
        pointRows,
        cameraOffsets,
        cameraSizes,
        cameraValueStarts,
        cameraValues,
        right,
      };
    }
    return blocks;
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
  function qualify(
    state: IAutoMovieRecoveryMapState,
    evaluation: IRecoveryMapEvaluation,
  ): IRecoveryMapJointModel {
    const blocks: IRecoveryMapSparseBlock[] = assembleSparseBlocks(
      state,
      evaluation.limitPx,
      evaluation.weight,
      evaluation.bend,
    );
    const model: IRecoveryMapJointModel = factorRecoveryMapSparseJointStep(
      blocks,
      cameraWidth,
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
  function within(
    ceilingPx: number,
    holds?: (state: IAutoMovieRecoveryMapState) => boolean,
  ): Problem {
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
        state: IAutoMovieRecoveryMapState,
        evaluation: IRecoveryMapEvaluation,
      ): IRecoveryMapJointModel =>
        ceilingPx < Infinity
          ? factorRecoveryMapSparseJointStep(
              assembleSparseBlocks(
                state,
                evaluation.limitPx,
                evaluation.weight,
                evaluation.bend,
              ),
              cameraWidth,
              0,
              budget,
            )
          : qualify(state, evaluation),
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
      RECOVERY_LEAST_SQUARES_RULES.cost * (policy.maximumReprojectionErrorPx * policy.maximumReprojectionErrorPx),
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
    return accepted &&
      acuteParallaxRadians! >= policy.minimumPointParallaxRadians;
  }
  /** Tell whether every landmark that a state admits is admitted still, so a map of accepted points stays one. */
  function holdPoints(
    from: IAutoMovieRecoveryMapState,
  ): (
    state: IAutoMovieRecoveryMapState,
  ) => boolean {
    const held: readonly boolean[] = from.landmarks.map((landmark): boolean =>
      admits(landmark, from),
    );
    return (state): boolean =>
      state.landmarks.every(
        (landmark, at): boolean => !held[at] || admits(landmark, state),
      );
  }
  const charts: Parameters<typeof evaluateRecoveryScenePoint>[3] = intrinsics.map(
    (matrix) => ({ matrix: [...matrix] }),
  );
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
    qualify(soft.state, evaluate(soft.state, Infinity, 0, 0)!);
    const inside: Outcome = enter(soft);
    outside =
      inside.interruption === null && inside.evaluation.worst >= limitPx;
    fit = inside.interruption === null && !outside
      ? join(inside, refine(inside.state, limitPx, budget.maxRefinementIterations - inside.iterations, holdPoints(inside.state))!)
      : inside;
    if (fit.interruption === null)
      qualify(fit.state, evaluate(fit.state, Infinity, 0, 0)!);
  }
  if (fit.interruption !== null) return fit.interruption;
  // A fit without an interruption was not interrupted, which the type does not say.
  const ended: Exclude<Outcome["termination"], "interrupted"> =
    fit.termination === "interrupted" ? "stalled" : fit.termination;
  const termination: IAutoMovieRecoveryMapJointResult["report"]["termination"] =
    outside && fit.iterations < budget.maxRefinementIterations
      ? "pixel-limit"
      : outside
        ? "iteration-budget"
        : ended;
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
