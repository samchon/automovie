import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionConsensus,
  IAutoMovieRecoverySceneAttempt,
  IAutoMovieRecoverySceneCandidate,
  IAutoMovieRecoverySceneCheckpoint,
  IAutoMovieRecoverySceneFeasibleRouting,
  IAutoMovieRecoverySceneQueue,
  IAutoMovieRecoverySceneWork,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  fitRecoveryResectionConsensus,
} from "../camera-pose-estimation/fitRecoveryResectionConsensus";
import {
  assertRecoverySceneLinearRetention,
} from "../camera-scene/assertRecoverySceneLinearRetention";
import { collectRecoverySceneSupport } from "../camera-scene/collectRecoverySceneSupport";
import {
  completeRecoverySceneCheckpoint,
} from "../camera-scene/completeRecoverySceneCheckpoint";
import {
  createRecoverySceneSeedReportObserver,
} from "../camera-scene/createRecoverySceneSeedReportObserver";
import {
  describeRecoverySceneRegistration,
} from "../camera-scene/describeRecoverySceneRegistration";
import {
  prepareRecoverySceneFeasibleRouting,
} from "../camera-scene/prepareRecoverySceneFeasibleRouting";
import {
  prepareRecoverySceneReportCapacity,
} from "../camera-scene/prepareRecoverySceneReportCapacity";
import { spendRecoverySceneWork } from "../camera-scene/spendRecoverySceneWork";
import { chooseRecoverySceneSeeds } from "../camera-tracks/chooseRecoverySceneSeeds";
import type { IRecoverySceneSeed } from "../camera-tracks/IRecoverySceneSeed";
import { linkRecoveryCameraTracks } from "../image-descriptors/linkRecoveryCameraTracks";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { arrangeRecoveryCameraScene } from "./arrangeRecoveryCameraScene";
import { growRecoverySeeds } from "./growRecoverySeeds";
import { restoreRecoveryCameraScene } from "./restoreRecoveryCameraScene";

/**
 * Grow sparse components from globally linked calibrated observations.
 *
 * View pairs are tried in the order of how well they fix their points, until
 * one takes in a third view. When a pair allows two motions, as a flat scene
 * does, a component is grown from each and the one that registers more is kept.
 * The views left over then start the next component. All of this runs in the
 * order of the view names, so the order of the input changes no value.
 */
export function createRecoveryCameraScene(
  input: IAutoMovieRecoveryCameraSceneInput,
  features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
  charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
  pairs: readonly IAutoMovieRecoveryTrackPair[],
  descriptorComparisons: number,
  checkpoint: AutoMovieRecoveryBudgetCallback.Progress,
  feasible?: IAutoMovieRecoveryFeasibleJointOptions | undefined,
): IAutoMovieResult<
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryCameraSceneEstimate | null
> {
  const order: number[] = input.views
    .map((_: unknown, at: number): number => at)
    .sort((one: number, other: number): number => (input.views[one]!.id < input.views[other]!.id ? -1 : 1));
  if (order.some((from: number, to: number): boolean => from !== to)) {
    const arranged: ReturnType<typeof arrangeRecoveryCameraScene> = arrangeRecoveryCameraScene(input, features, charts, pairs, order);
    const result: ReturnType<typeof createRecoveryCameraScene> = createRecoveryCameraScene(
      arranged.input,
      arranged.features,
      arranged.charts,
      arranged.pairs,
      descriptorComparisons,
      checkpoint,
      feasible,
    );
    if (result.success) return { ...result, value: restoreRecoveryCameraScene(result.value, order) };
    return { ...result, value: result.value && restoreRecoveryCameraScene(result.value, order) };
  }
  // An absent request keeps the original post-seed ledger allocation. An
  // explicit request owns the same single ledger before its setup charge.
  const routingWork: IAutoMovieRecoverySceneWork | null =
    feasible === undefined
      ? null
      : {
          cameraAttempts: 0,
          resectionTrials: 0,
          triangulations: 0,
          triangulationRefusals: 0,
          jointFits: 0,
          jointIterationAttempts: 0,
          linearWork: 0,
        };
  const routed: ReturnType<typeof prepareRecoverySceneFeasibleRouting> | null =
    routingWork === null
      ? null
      : prepareRecoverySceneFeasibleRouting(
          input.budget,
          feasible!,
          routingWork,
        );
  if (routed?.success === false) return routed;
  let routing: IAutoMovieRecoverySceneFeasibleRouting | null = routed?.value ??
    null;
  let callbackFailed: boolean = false;
  const notify: AutoMovieRecoveryBudgetCallback.Progress =
    (
      phase: string,
      completed: number,
      total: number,
    ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus => {
      if (routing !== null) {
          const charged: ReturnType<typeof spendRecoverySceneWork> = spendRecoverySceneWork(
            routingWork!,
            routing.execution,
            "linearWork",
            32,
          );
          if (!charged.success) return charged;
      }
      try {
        return checkpoint(phase, completed, total);
      } catch (error: unknown) {
        callbackFailed = true;
        throw error;
      }
    };
  const linkage: ReturnType<typeof linkRecoveryCameraTracks> = linkRecoveryCameraTracks(
    features,
    pairs,
    routing?.execution ?? input.budget,
  );
  if (!linkage.success) return linkage;
  const linked: IAutoMovieRecoveryTrackLinkage = linkage.value;
  const trackById: Map<number, (typeof linked.tracks)[number]> = new Map(
    linked.tracks.map(
      (
        track: (typeof linked.tracks)[number],
      ): [number, (typeof linked.tracks)[number]] => [track.id, track],
    ),
  );
  const measured: Map<string, IAutoMovieRecoveryCameraPairEstimate> = new Map();
  // Every growth starts from the same capacity and charges one ledger.
  const capacity: IAutoMovieRecoverySceneFeasibleRouting | null = routing;
  const work: IAutoMovieRecoverySceneWork = routingWork ?? {
    cameraAttempts: 0,
    resectionTrials: 0,
    triangulations: 0,
    triangulationRefusals: 0,
    jointFits: 0,
    jointIterationAttempts: 0,
    linearWork: 0,
  };
  function grow(
    { views: seedViews, estimate: seed }: IRecoverySceneSeed,
    open: ReadonlySet<number>,
    interruption?: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>,
  ): ReturnType<typeof createRecoveryCameraScene> {
    routing = capacity;
    const result: IAutoMovieRecoveryCameraSceneEstimate = {
      schema: "automovie-recovery-camera-scene-estimate-v1",
      objectId: input.objectId,
      cohort: input.cohort,
      status: "refused",
      stopReason: "seed-refused",
      refusalReasons: [],
      sources: input.views.map(
        (
          view: (typeof input.views)[number],
        ): IAutoMovieRecoveryCameraSceneEstimate["sources"][number] => ({
          id: view.id,
          sourceSha256: view.sourceSha256,
          pixelProvenance: view.pixelProvenance,
          width: view.width,
          height: view.height,
          camera: {
            ...view.camera,
            focalPx: [...view.camera.focalPx],
            principalPointPx: [...view.camera.principalPointPx],
          },
        }),
      ),
      seedViews: [...seedViews],
      seed,
      policy: { ...input.policy },
      budget: routing?.declared ?? { ...input.budget },
      gauge: "first-camera-unit-seed-baseline",
      metricScale: "unknown",
      poses: input.views.map((): null => null),
      registeredViews: [],
      unregisteredViews: input.views.map((_: unknown, at: number): number => at),
      registration: [],
      revision: 0,
      landmarks: [],
      featureCounts: features.map(
        (feature: (typeof features)[number]): number => feature.points.length,
      ),
      descriptorComparisons,
      intersectionMatches: linked.intersectionMatches,
      linkedObservations: linked.linkedObservations,
      linkedTracks: linked.components,
      conflictingTracks: linked.conflictingComponents,
      untriangulatedTracks: linked.tracks.length,
      refusedTracks: [],
      attempts: [],
      work,
      joint: null,
      maximumReprojectionErrorPx: null,
      minimumPointParallaxRadians: null,
      others: [],
    };
    let support: IAutoMovieRecoverySceneCandidate[][] =
      collectRecoverySceneSupport(
        result.landmarks,
        trackById,
        input.views.length,
      );
    function publish(): IAutoMovieRecoveryCameraSceneEstimate {
      result.registration = describeRecoverySceneRegistration(result, support);
      return result;
    }
    function finish(): IAutoMovieResult.ISuccess<IAutoMovieRecoveryCameraSceneEstimate, IAutoMovieRecoveryError> {
      return { success: true, value: publish() };
    }
    function budgetRefusal(
      errors: readonly IAutoMovieRecoveryError[],
      attempt?: IAutoMovieRecoverySceneAttempt,
    ): IAutoMovieResult.IFailure<IAutoMovieRecoveryCameraSceneEstimate, IAutoMovieRecoveryError> {
      if (errors.some(({ kind }): boolean => kind === "cancelled"))
        return { success: false, value: publish(), errors };
      const reasons: string[] = errors.map(({ reason }): string => reason);
      if (attempt !== undefined) {
        attempt.outcome = "budget-exhausted";
        attempt.errors = errors;
        attempt.reasons = reasons;
      }
      result.stopReason = "budget-exhausted";
      result.errors = errors;
      result.refusalReasons.push(...reasons);
      return { success: false, value: publish(), errors };
    }
    function commit(proposal: IAutoMovieRecoverySceneCheckpoint): void {
      result.poses = proposal.poses;
      result.landmarks = proposal.landmarks;
      result.refusedTracks = proposal.refusedTracks;
      result.joint = proposal.joint;
      result.maximumReprojectionErrorPx = proposal.maximumReprojectionErrorPx;
      result.minimumPointParallaxRadians = proposal.minimumPointParallaxRadians;
      result.registeredViews = result.poses.flatMap(
        (pose: IAutoMovieRecoveryMapPose | null, at: number): number[] =>
          pose === null ? [] : [at],
      );
      result.unregisteredViews = result.poses.flatMap(
        (pose: IAutoMovieRecoveryMapPose | null, at: number): number[] =>
          pose === null ? [at] : [],
      );
      result.untriangulatedTracks =
        linked.tracks.length - result.landmarks.length;
      result.status =
        result.registeredViews.length > 2
          ? "accepted-sparse-component"
          : "seed-only";
      support = collectRecoverySceneSupport(
        result.landmarks,
        trackById,
        input.views.length,
      );
    }
    if (interruption !== undefined) return { ...interruption, value: publish() };
    if (seed.pose === null) {
      result.refusalReasons.push("seed-pair-refused");
      return finish();
    }
    const initialPoses: (IAutoMovieRecoveryMapPose | null)[] = input.views.map(
      (): null => null,
    );
    initialPoses[seedViews[0]] = {
      rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      translation: [0, 0, 0],
    };
    initialPoses[seedViews[1]] = {
      rotation: seed.pose.rotation.slice(),
      translation: [...seed.pose.translation],
    };
    try {
      if (routing !== null) {
        const reserved: ReturnType<typeof prepareRecoverySceneReportCapacity> =
          prepareRecoverySceneReportCapacity(routing, result.work);
        if (!reserved.success) {
          if (
            reserved.errors.some(({ kind }): boolean => kind === "scene-budget")
          )
            return budgetRefusal(reserved.errors);
          result.errors = reserved.errors;
          result.refusalReasons.push(
            ...reserved.errors.map(({ reason }): string => reason),
          );
          return finish();
        }
        routing = reserved.value;
      }
      const observer: ReturnType<typeof createRecoverySceneSeedReportObserver> =
        createRecoverySceneSeedReportObserver(
          result,
          result.work,
          routing?.execution ?? input.budget,
        );
      if (!observer.success) return budgetRefusal(observer.errors);
      const initial: ReturnType<typeof completeRecoverySceneCheckpoint> =
        completeRecoverySceneCheckpoint(
          initialPoses,
          [],
          linked.tracks,
          charts,
          input.policy,
          routing?.execution ?? input.budget,
          result.work,
          (): ReturnType<typeof notify> => notify("scene-seed-component", 0, 1),
          observer.value,
          undefined,
          routing?.feasible,
          routing?.reporting,
          seedViews,
        );
      if (!initial.success) {
        if (initial.errors.some(({ kind }): boolean => kind === "cancelled"))
          return { ...initial, value: publish() };
        if (initial.errors.some(({ kind }): boolean => kind === "scene-budget"))
          return budgetRefusal(initial.errors);
        result.errors = initial.errors;
        result.refusalReasons.push(
          ...initial.errors.map(({ reason }): string => reason),
        );
        return finish();
      }
      delete result.refusedSeedJoint;
      commit(initial.value);
    } catch (error: unknown) {
      const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(error);
      if (callbackFailed || refusal === null) throw error;
      result.refusalReasons.push(refusal.message);
      return finish();
    }
    while (result.unregisteredViews.length > 0) {
      const queue: IAutoMovieRecoverySceneQueue[] = result.unregisteredViews
        .filter((view: number): boolean => open.has(view))
        .map(
          (view: number): IAutoMovieRecoverySceneQueue => ({
            view,
            candidates: support[view]!,
          }),
        )
        .filter(
          (item: IAutoMovieRecoverySceneQueue): boolean =>
            item.candidates.length >= input.policy.minimumResectionInliers,
        )
        .sort(
          (
            a: IAutoMovieRecoverySceneQueue,
            b: IAutoMovieRecoverySceneQueue,
          ): number =>
            b.candidates.length - a.candidates.length ||
            (input.views[a.view]!.id < input.views[b.view]!.id
              ? -1
              : input.views[a.view]!.id > input.views[b.view]!.id
                ? 1
                : 0),
        );
      let grew: boolean = false;
      for (const item of queue) {
        const polled: ReturnType<typeof checkpoint> = checkpoint(
          "scene-camera-attempt",
          result.registeredViews.length,
          input.views.length,
        );
        if (polled?.success === false) return { ...polled, value: publish() };
        const attempt: IAutoMovieRecoverySceneAttempt = {
          viewIndex: item.view,
          revision: result.revision,
          candidates: item.candidates.length,
          outcome: "resection-refused",
          reasons: [],
          resection: null,
          joint: null,
          proposedLandmarks: null,
          proposedObservations: null,
        };
        try {
          const started: ReturnType<typeof spendRecoverySceneWork> = spendRecoverySceneWork(
            result.work,
            routing?.execution ?? input.budget,
            "cameraAttempts",
            1,
          );
          if (!started.success) return budgetRefusal(started.errors, attempt);
          result.attempts.push(attempt);
          // The nine-column pose design, its factors and six-coordinate
          // resection scratch are bounded before candidate coordinate arrays.
          const retained: ReturnType<typeof assertRecoverySceneLinearRetention> = assertRecoverySceneLinearRetention(
            routing?.execution ?? input.budget,
            result.registeredViews.length,
            result.landmarks.reduce(
              (
                sum: number,
                landmark: (typeof result.landmarks)[number],
              ): number => sum + landmark.observations.length,
              0,
            ),
            result.landmarks.length,
            128 * item.candidates.length + 2048,
          );
          if (!retained.success) return budgetRefusal(retained.errors, attempt);
          const resected: ReturnType<typeof fitRecoveryResectionConsensus> =
            fitRecoveryResectionConsensus(
              item.candidates.map(
                (
                  candidate: (typeof item.candidates)[number],
                ): [number, number, number] =>
                  result.landmarks[candidate.landmark]!.point,
              ),
              item.candidates.map(
                (candidate: (typeof item.candidates)[number]): [number, number] =>
                  candidate.observation.pixel,
              ),
              charts[item.view]!.matrix,
              charts[item.view]!.inverse,
              input.policy,
              routing?.execution ?? input.budget,
              (): ReturnType<typeof notify> =>
                notify(
                  "scene-resection",
                  result.work.resectionTrials,
                  (routing?.execution ?? input.budget).maxTotalResectionTrials,
                ),
              (): ReturnType<typeof spendRecoverySceneWork> =>
                spendRecoverySceneWork(
                  result.work,
                  routing?.execution ?? input.budget,
                  "resectionTrials",
                  1,
                ),
            );
          const resection: IAutoMovieRecoveryResectionConsensus = resected.value;
          attempt.resection = {
            candidates: item.candidates.length,
            inliers: resection.indices.length,
            trials: resection.trials,
            requiredTrials: resection.requiredTrials,
            localRefinements: resection.localRefinements,
            numericalRefusals: resection.numericalRefusals,
            finalRefits: resection.finalRefits,
            stable: resection.stable,
            alternatives: resection.alternatives?.length ?? null,
            converged: resection.refinement?.converged ?? null,
            refusalReasons: resection.refusalReasons.slice(),
          };
          if (!resected.success) return budgetRefusal(resected.errors, attempt);
          if (resection.pose === null) {
            attempt.reasons = resection.refusalReasons.slice();
            continue;
          }
          const proposedPoses: (IAutoMovieRecoveryMapPose | null)[] =
            result.poses.slice();
          proposedPoses[item.view] = resection.pose;
          attempt.outcome = "joint-refused";
          const checkpointResult: ReturnType<typeof completeRecoverySceneCheckpoint> =
            completeRecoverySceneCheckpoint(
              proposedPoses,
              result.landmarks,
              linked.tracks,
              charts,
              input.policy,
              routing?.execution ?? input.budget,
              result.work,
              (): ReturnType<typeof notify> =>
                notify(
                  "scene-joint-component",
                  result.registeredViews.length,
                  input.views.length,
                ),
              (
                points: number,
                observations: number,
                report: IAutoMovieRecoverySceneAttempt["joint"],
              ): undefined => {
                attempt.proposedLandmarks = points;
                attempt.proposedObservations = observations;
                attempt.joint = report;
                return undefined;
              },
              undefined,
              routing?.feasible,
              routing?.reporting,
              seedViews,
            );
          const proposal: IAutoMovieRecoverySceneCheckpoint | null = checkpointResult.value;
          if (proposal !== null) {
            attempt.joint = proposal.joint;
            attempt.proposedLandmarks = proposal.proposedLandmarks;
            attempt.proposedObservations = proposal.proposedObservations;
          }
          if (!checkpointResult.success) {
            if (
              checkpointResult.errors.some(({ kind }): boolean => kind === "cancelled")
            )
              return { ...checkpointResult, value: publish() };
            if (
              checkpointResult.errors.some(({ kind }): boolean => kind === "scene-budget")
            )
              return budgetRefusal(checkpointResult.errors, attempt);
            attempt.errors = checkpointResult.errors;
            attempt.reasons =
              checkpointResult.errors.map(({ reason }): string => reason);
            continue;
          }
          commit(checkpointResult.value);
          result.revision++;
          attempt.outcome = "accepted";
          grew = true;
          break;
        } catch (error: unknown) {
          const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(error);
          if (callbackFailed || refusal === null) throw error;
          attempt.reasons.push(refusal.message);
        }
      }
      if (!grew) break;
    }
    result.stopReason =
      result.unregisteredViews.length === 0
        ? "all-registered"
        : "no-qualified-growth";
    if (result.stopReason === "no-qualified-growth")
      result.refusalReasons.push("no-further-qualified-camera-transaction");
    return finish();
  }
  /** Build the component of the first pair that takes in a third view. */
  function build(open: ReadonlySet<number>): ReturnType<typeof createRecoveryCameraScene> {
    const chosen: ReturnType<typeof chooseRecoverySceneSeeds> = chooseRecoverySceneSeeds(
      input,
      features,
      charts,
      pairs,
      linked.tracks,
      open,
      measured,
      checkpoint,
    );
    if (!chosen.success) {
      const stopped: IRecoverySceneSeed | undefined = chosen.value.at(-1);
      return stopped === undefined ? { ...chosen, value: null } : grow(stopped, open, chosen);
    }
    let best: IAutoMovieRecoveryCameraSceneEstimate | null = null;
    for (const seed of chosen.value) {
      if (best !== null && seed.estimate.pose === null) break;
      const next: ReturnType<typeof createRecoveryCameraScene> = growRecoverySeeds(
        seed.estimate,
        (estimate: IAutoMovieRecoveryCameraPairEstimate): ReturnType<typeof createRecoveryCameraScene> =>
          grow({ views: seed.views, estimate }, open),
        ({ registeredViews }: IAutoMovieRecoveryCameraSceneEstimate): number => registeredViews.length,
      );
      if (next.value !== null && next.value.registeredViews.length > (best?.registeredViews.length ?? -1))
        best = next.value;
      if (!next.success) return { ...next, value: best };
      if (next.value.registeredViews.length >= Math.min(3, open.size)) break;
    }
    if (best === null) throw new Error("camera-scene: the matches of at least one view pair are required");
    return { success: true, value: best };
  }
  const open: Set<number> = new Set(order);
  const components: IAutoMovieRecoveryCameraSceneEstimate[] = [];
  let failure: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError> | null = null;
  // A named seed asks for its component alone.
  while (components.length === 0 || (input.seedViews === undefined && open.size > 1)) {
    const built: ReturnType<typeof createRecoveryCameraScene> = build(open);
    const cameras: readonly number[] = built.value?.registeredViews ?? [];
    if (built.value !== null && (components.length === 0 || cameras.length > 0)) components.push(built.value);
    if (!built.success) failure = built;
    if (failure !== null || cameras.length === 0) break;
    for (const view of cameras) open.delete(view);
  }
  const [main, ...others]: IAutoMovieRecoveryCameraSceneEstimate[] = components.sort(
    (one: IAutoMovieRecoveryCameraSceneEstimate, other: IAutoMovieRecoveryCameraSceneEstimate): number =>
      other.registeredViews.length - one.registeredViews.length || other.landmarks.length - one.landmarks.length,
  );
  if (main === undefined) return { ...failure!, value: null };
  main.others = others;
  return failure === null ? { success: true, value: main } : { ...failure, value: main };
}
