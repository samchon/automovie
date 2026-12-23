import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryMapJointFit,
  IAutoMovieRecoveryMapJointResult,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoverySceneCheckpoint,
  IAutoMovieRecoverySceneCheckpointTrace,
  IAutoMovieRecoverySceneGrowth,
  IAutoMovieRecoverySceneLandmark,
  IAutoMovieRecoveryScenePointEvaluation,
  IAutoMovieRecoverySceneWork,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieResult,
} from "@automovie/interface";

import { refineRecoveryCameraMap } from "../camera-sparse-fit/refineRecoveryCameraMap";
import { recoveryFinding } from "../operation-results/recoveryFinding";
import { checkRecoverySceneBudget } from "./checkRecoverySceneBudget";
import { evaluateRecoveryScenePoint } from "./evaluateRecoveryScenePoint";
import { growRecoverySceneLandmarks } from "./growRecoverySceneLandmarks";

/**
 * Complete a detached candidate scene in the gauge of two registered views.
 *
 * @param anchors The view held at the origin, then the view held at the unit
 *   baseline. Without them, the first two registered views.
 */
export function completeRecoverySceneCheckpoint(
  initialPoses: readonly (IAutoMovieRecoveryMapPose | null)[],
  initialLandmarks: readonly IAutoMovieRecoveryMapLandmark[],
  tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraSceneBudget,
  work: IAutoMovieRecoverySceneWork,
  checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
  onProposal:
    | AutoMovieRecoveryBudgetCallback.Proposal
    | undefined = (): undefined => undefined,
  onTrace?:
    | ((trace: IAutoMovieRecoverySceneCheckpointTrace) => void)
    | undefined,
  feasible?: IAutoMovieRecoveryFeasibleJointOptions | undefined,
  anchors?: readonly [number, number] | undefined,
): IAutoMovieResult<
  IAutoMovieRecoverySceneCheckpoint,
  IAutoMovieRecoveryError,
  IAutoMovieRecoverySceneCheckpoint | null
> {
  let poses: (IAutoMovieRecoveryMapPose | null)[] = initialPoses.map(
    (
      pose: IAutoMovieRecoveryMapPose | null,
    ): IAutoMovieRecoveryMapPose | null =>
      pose === null
        ? null
        : {
            rotation: pose.rotation.slice(),
            translation: [...pose.translation],
          },
  );
  const registered: number[] = poses.flatMap(
    (pose: IAutoMovieRecoveryMapPose | null, at: number): number[] =>
      pose === null ? [] : [at],
  );
  const [origin, partner]: readonly number[] = anchors ?? registered;
  if (
    origin === undefined || partner === undefined || origin === partner ||
    !registered.includes(origin) || !registered.includes(partner)
  )
    throw new Error("camera-scene: two registered views must anchor the gauge");
  // The fit holds the gauge on its first two cameras.
  const active: number[] = [
    origin,
    partner,
    ...registered.filter((view: number): boolean => view !== origin && view !== partner),
  ];
  const indices: Map<number, number> = new Map(
    active.map((view: number, at: number): [number, number] => [view, at]),
  );
  const grown: ReturnType<typeof growRecoverySceneLandmarks> = growRecoverySceneLandmarks(
    tracks,
    initialLandmarks,
    poses,
    charts,
    policy,
    budget,
    work,
    checkpoint,
  );
  if (!grown.success) return grown;
  let proposal: IAutoMovieRecoverySceneGrowth = grown.value;
  let lastJoint: IAutoMovieRecoveryMapJointFit | null = null;
  let lastErrorPx: number | null = null,
    lastParallaxRadians: number | null = null;
  let pass: number = 0;
  function refuse(
    errors: readonly IAutoMovieRecoveryError[],
    count: number,
  ): IAutoMovieResult.IFailure<IAutoMovieRecoverySceneCheckpoint, IAutoMovieRecoveryError> {
    return {
      success: false,
      errors,
      value: {
        accepted: false,
        reasons: errors.map(({ reason }): string => reason),
        poses: [],
        landmarks: [],
        refusedTracks: [],
        joint: lastJoint,
        proposedLandmarks: proposal.landmarks.length,
        proposedObservations: count,
        maximumReprojectionErrorPx: lastErrorPx,
        minimumPointParallaxRadians: lastParallaxRadians,
      },
    };
  }
  while (true) {
    const polled: ReturnType<typeof checkpoint> = checkpoint();
    if (polled?.success === false) return polled;
    const count: number = proposal.landmarks.reduce(
      (sum: number, landmark: IAutoMovieRecoveryMapLandmark): number =>
        sum + landmark.observations.length,
      0,
    );
    const proposed: ReturnType<typeof onProposal> = onProposal(
      proposal.landmarks.length,
      count,
      lastJoint,
      proposal.refusedTracks,
    );
    if (proposed?.success === false) return refuse(proposed.errors, count);
    const spent: ReturnType<typeof checkRecoverySceneBudget> =
      checkRecoverySceneBudget(work, budget, "jointFits");
    if (spent !== undefined) return refuse(spent.errors, count);
    work.jointFits++;
    const compact: IAutoMovieRecoveryMapLandmark[] = proposal.landmarks.map(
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
            viewIndex: indices.get(observation.viewIndex)!,
          }),
        ),
      }),
    );
    onTrace?.(
      structuredClone({
        phase: "before-joint",
        pass,
        activeViews: active,
        poses: active.map(
          (view: number): IAutoMovieRecoveryMapPose => poses[view]!,
        ),
        landmarks: compact,
        joint: null,
      }),
    );
    const fit: ReturnType<typeof refineRecoveryCameraMap> = refineRecoveryCameraMap(
      active.map((view: number): IAutoMovieRecoveryMapPose => poses[view]!),
      compact,
      active.map((view: number): number[] => charts[view]!.matrix),
      policy,
      budget,
      checkpoint,
      feasible,
    );
    if (!fit.success) return refuse(fit.errors, count);
    const refined: IAutoMovieRecoveryMapJointResult = fit.value;
    lastJoint = refined.report;
    work.jointIterations += lastJoint.iterations;
    onTrace?.(
      structuredClone({
        phase: "after-joint",
        pass,
        activeViews: active,
        poses: refined.poses,
        landmarks: refined.landmarks,
        joint: lastJoint,
      }),
    );
    const reported: ReturnType<typeof onProposal> = onProposal(
      proposal.landmarks.length,
      count,
      lastJoint,
      proposal.refusedTracks,
    );
    if (reported?.success === false) return refuse(reported.errors, count);
    const nextPoses: (IAutoMovieRecoveryMapPose | null)[] = poses.map(
      (): null => null,
    );
    active.forEach((view: number, at: number): void => {
      nextPoses[view] = refined.poses[at]!;
    });
    const reasons: Set<string> = new Set();
    if (!lastJoint.converged) reasons.add("joint-not-converged");
    let maximumReprojectionErrorPx: number = 0,
      minimumPointParallaxRadians: number = Infinity;
    // A point on or behind a camera plane has no pixel distance.
    let behind: boolean = false;
    const landmarks: IAutoMovieRecoverySceneLandmark[] = [];
    for (const landmark of refined.landmarks) {
      const observations: IAutoMovieRecoveryMapObservation[] =
        landmark.observations.map(
          (
            observation: IAutoMovieRecoveryMapObservation,
          ): IAutoMovieRecoveryMapObservation => ({
            ...observation,
            pixel: [...observation.pixel],
            viewIndex: active[observation.viewIndex]!,
          }),
        );
      const measured: IAutoMovieRecoveryScenePointEvaluation =
        evaluateRecoveryScenePoint(
          landmark.point,
          observations,
          nextPoses,
          charts,
          policy,
        );
      measured.reasons.forEach((reason: string): void => {
        reasons.add(reason);
      });
      if (measured.maximumReprojectionPx === null) behind = true;
      else
        maximumReprojectionErrorPx = Math.max(
          maximumReprojectionErrorPx,
          measured.maximumReprojectionPx,
        );
      if (measured.acuteParallaxRadians !== null)
        minimumPointParallaxRadians = Math.min(
          minimumPointParallaxRadians,
          measured.acuteParallaxRadians,
        );
      if (
        !measured.accepted ||
        measured.supportingViews === null ||
        measured.acuteParallaxRadians === null
      )
        continue;
      landmarks.push({
        id: landmark.id,
        point: [...landmark.point],
        observations,
        supportingViews: measured.supportingViews,
        acuteParallaxRadians: measured.acuteParallaxRadians,
      });
    }
    lastErrorPx = behind ? null : maximumReprojectionErrorPx;
    lastParallaxRadians = minimumPointParallaxRadians !== Infinity ? minimumPointParallaxRadians : null;
    if (landmarks.length !== refined.landmarks.length)
      reasons.add("final-point-qualification");
    if (reasons.size > 0)
      return refuse(
        [...reasons].map((reason: string): IAutoMovieRecoveryError =>
          recoveryFinding("scene-checkpoint", "refused", reason),
        ),
        count,
      );
    const extended: ReturnType<typeof growRecoverySceneLandmarks> = growRecoverySceneLandmarks(
      tracks,
      landmarks,
      nextPoses,
      charts,
      policy,
      budget,
      work,
      checkpoint,
    );
    if (!extended.success) return refuse(extended.errors, count);
    const completed: IAutoMovieRecoverySceneGrowth = extended.value;
    if (completed.addedLandmarks === 0 && completed.addedObservations === 0)
      return {
        success: true,
        value: {
          accepted: true,
          reasons: [],
          poses: nextPoses,
          landmarks,
          refusedTracks: completed.refusedTracks,
          joint: lastJoint,
          proposedLandmarks: landmarks.length,
          proposedObservations: count,
          maximumReprojectionErrorPx,
          minimumPointParallaxRadians,
        },
      };
    poses = nextPoses;
    proposal = completed;
    pass++;
  }
}
