import type {
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionConsensus,
  IAutoMovieRecoverySceneAttempt,
  IAutoMovieRecoverySceneCandidate,
  IAutoMovieRecoverySceneCheckpoint,
  IAutoMovieRecoverySceneQueue,
  IAutoMovieRecoverySceneTrackRefusal,
  IAutoMovieRecoverySceneWork,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "../contracts";

import {
  fitRecoveryResectionConsensus,
} from "../camera-pose-estimation/fitRecoveryResectionConsensus";
import { checkRecoverySceneBudget } from "../camera-scene/checkRecoverySceneBudget";
import { collectRecoverySceneSupport } from "../camera-scene/collectRecoverySceneSupport";
import {
  completeRecoverySceneCheckpoint,
} from "../camera-scene/completeRecoverySceneCheckpoint";
import {
  describeRecoverySceneRegistration,
} from "../camera-scene/describeRecoverySceneRegistration";
import { endsRecoveryScene } from "../camera-scene/endsRecoveryScene";
import type { IRecoverySceneSeed } from "../camera-tracks/IRecoverySceneSeed";
import { chooseRecoverySceneSeeds } from "../camera-tracks/chooseRecoverySceneSeeds";
import { linkRecoveryCameraTracks } from "../image-descriptors/linkRecoveryCameraTracks";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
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
  withinPixelLimit?: boolean | undefined,
): IAutoMovieResult<
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryCameraSceneEstimate | null
> {
  const order: number[] = input.views
    .map((_: unknown, at: number): number => at)
    .sort((one: number, other: number): number => (input.views[one]!.id < input.views[other]!.id ? -1 : 1));
  if (order.some((from: number, to: number): boolean => from !== to)) {
    const arranged: ReturnType<typeof arrangeRecoveryCameraScene> = arrangeRecoveryCameraScene(
      input,
      features,
      charts,
      pairs,
      order,
    );
    const result: ReturnType<typeof createRecoveryCameraScene> = createRecoveryCameraScene(
      arranged.input,
      arranged.features,
      arranged.charts,
      arranged.pairs,
      descriptorComparisons,
      checkpoint,
      withinPixelLimit,
    );
    if (result.success)
      return { ...result, value: restoreRecoveryCameraScene(result.value, order) };
    return {
      ...result,
      value: result.value && restoreRecoveryCameraScene(result.value, order),
    };
  }
  let callbackFailed: boolean = false;
  const notify: AutoMovieRecoveryBudgetCallback.Progress =
    (
      phase: string,
      completed: number,
      total: number,
    ): AutoMovieRecoveryBudgetCallback.ICheckpointStatus => {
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
    input.budget,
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
  // All growths count into one record.
  const work: IAutoMovieRecoverySceneWork = {
    cameraAttempts: 0,
    resectionTrials: 0,
    triangulations: 0,
    triangulationRefusals: 0,
    jointFits: 0,
    jointIterations: 0,
  };
  function grow(
    { views: seedViews, estimate: seed }: IRecoverySceneSeed,
    open: ReadonlySet<number>,
    interruption?: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError>,
  ): ReturnType<typeof createRecoveryCameraScene> {
    const result: IAutoMovieRecoveryCameraSceneEstimate = {
      schema: "automovie-recovery-camera-scene-estimate-v1",
      objectId: input.objectId,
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
      budget: { ...input.budget },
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
    /** Keep what is registered and say what ended the growth. */
    function stop(
      errors: readonly IAutoMovieRecoveryError[],
      attempt?: IAutoMovieRecoverySceneAttempt,
    ): IAutoMovieResult.IFailure<IAutoMovieRecoveryCameraSceneEstimate, IAutoMovieRecoveryError> {
      const reasons: string[] = errors.map(({ reason }): string => reason);
      const cause: "budget-exhausted" | "cancelled" =
        errors.some(({ kind }): boolean => kind === "scene-budget")
          ? "budget-exhausted"
          : "cancelled";
      if (attempt !== undefined) {
        attempt.outcome = cause;
        attempt.errors = errors;
        attempt.reasons = reasons;
      }
      result.stopReason = cause;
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
    if (interruption !== undefined) return stop(interruption.errors);
    if (!seed.success) {
      result.refusalReasons.push("seed-pair-refused");
      // Such a pose is better than no camera at all, but worse than no further component.
      if (components.length > 0) return finish();
    }
    if (seed.pose === null) return finish();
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
      const initial: ReturnType<typeof completeRecoverySceneCheckpoint> =
        completeRecoverySceneCheckpoint(
          initialPoses,
          [],
          linked.tracks,
          charts,
          input.policy,
          input.budget,
          result.work,
          (): ReturnType<typeof notify> => notify("scene-seed-component", 0, 1),
          (
            _points: number,
            _observations: number,
            report: IAutoMovieRecoverySceneAttempt["joint"],
            refusedTracks: readonly IAutoMovieRecoverySceneTrackRefusal[],
          ): undefined => {
            if (report !== null) result.refusedSeedJoint = report;
            result.refusedTracks = [...refusedTracks];
          },
          undefined,
          withinPixelLimit,
          seedViews,
        );
      if (!initial.success) {
        if (endsRecoveryScene(initial.errors)) return stop(initial.errors);
        result.errors = initial.errors;
        result.refusalReasons.push(
          ...initial.errors.map(({ reason }): string => reason),
        );
        return finish();
      }
      delete result.refusedSeedJoint;
      commit(initial.value);
    } catch (error: unknown) {
      const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(
        error,
      );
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
        if (polled?.success === false) return stop(polled.errors);
        const spent: ReturnType<typeof checkRecoverySceneBudget> =
          checkRecoverySceneBudget(work, input.budget, "cameraAttempts") ??
          checkRecoverySceneBudget(work, input.budget, "resectionTrials");
        if (spent !== undefined) return stop(spent.errors);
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
          maximumReprojectionErrorPx: null,
          minimumPointParallaxRadians: null,
        };
        try {
          result.work.cameraAttempts++;
          result.attempts.push(attempt);
          // The last registration of the run draws what the total leaves.
          const maxResectionTrials: number = Math.min(
            input.budget.maxResectionTrials,
            (input.budget.maxTotalResectionTrials ?? Infinity) - work.resectionTrials,
          );
          const resected: ReturnType<typeof fitRecoveryResectionConsensus> =
            fitRecoveryResectionConsensus(
              item.candidates.map(
                (
                  candidate: (typeof item.candidates)[number],
                ): [number, number, number] =>
                  result.landmarks[candidate.landmark]!.point,
              ),
              item.candidates.map(
                (
                  candidate: (typeof item.candidates)[number],
                ): [number, number] =>
                  candidate.observation.pixel,
              ),
              charts[item.view]!.matrix,
              charts[item.view]!.inverse,
              input.policy,
              { ...input.budget, maxResectionTrials },
              (): ReturnType<typeof notify> =>
                notify(
                  "scene-resection",
                  result.registeredViews.length,
                  input.views.length,
                ),
            );
          const resection: IAutoMovieRecoveryResectionConsensus = resected.value;
          result.work.resectionTrials += resection.trials;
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
          if (!resected.success) return stop(resected.errors, attempt);
          if (resection.pose === null) {
            // With fewer trials than one view may have, the refusal says nothing of the view.
            const cut: ReturnType<typeof checkRecoverySceneBudget> =
              maxResectionTrials < input.budget.maxResectionTrials
                ? checkRecoverySceneBudget(
                    work,
                    input.budget,
                    "resectionTrials",
                  )
                : undefined;
            if (cut !== undefined) return stop(cut.errors, attempt);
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
              input.budget,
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
              withinPixelLimit,
              seedViews,
            );
          const proposal: IAutoMovieRecoverySceneCheckpoint | null = checkpointResult.value;
          if (proposal !== null) {
            attempt.joint = proposal.joint;
            attempt.proposedLandmarks = proposal.proposedLandmarks;
            attempt.proposedObservations = proposal.proposedObservations;
            attempt.maximumReprojectionErrorPx =
              proposal.maximumReprojectionErrorPx;
            attempt.minimumPointParallaxRadians =
              proposal.minimumPointParallaxRadians;
          }
          if (!checkpointResult.success) {
            if (endsRecoveryScene(checkpointResult.errors))
              return stop(checkpointResult.errors, attempt);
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
          const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(
            error,
          );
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
  function build(
    open: ReadonlySet<number>,
  ): ReturnType<typeof createRecoveryCameraScene> {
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
      return stopped === undefined
        ? { ...chosen, value: null }
        : grow(stopped, open, chosen);
    }
    let best: IAutoMovieRecoveryCameraSceneEstimate | null = null;
    for (const seed of chosen.value) {
      // A pair that missed a check serves only when no other gave a camera.
      if (
        best !== null &&
        best.registeredViews.length > 0 &&
        !seed.estimate.success
      )
        break;
      const next: ReturnType<typeof createRecoveryCameraScene> = growRecoverySeeds(
        seed.estimate,
        (
          estimate: IAutoMovieRecoveryCameraPairEstimate,
        ): ReturnType<typeof createRecoveryCameraScene> =>
          grow({ views: seed.views, estimate }, open),
        ({ registeredViews }: IAutoMovieRecoveryCameraSceneEstimate): number => registeredViews.length,
      );
      if (
        next.value !== null &&
        next.value.registeredViews.length > (best?.registeredViews.length ??
        -1)
      )
        best = next.value;
      if (!next.success) return { ...next, value: best };
      if (next.value.registeredViews.length >= Math.min(3, open.size)) break;
    }
    if (best === null)
      throw new Error("camera-scene: the matches of at least one view pair are required");
    return { success: true, value: best };
  }
  const open: Set<number> = new Set(order);
  const components: IAutoMovieRecoveryCameraSceneEstimate[] = [];
  let failure: IAutoMovieResult.IFailure<unknown, IAutoMovieRecoveryError> | null = null;
  // A named seed asks for its component alone.
  while (
    components.length === 0 ||
    (input.seedViews === undefined &&
    open.size > 1)
  ) {
    const built: ReturnType<typeof createRecoveryCameraScene> = build(open);
    const cameras: readonly number[] = built.value?.registeredViews ?? [];
    if (built.value !== null && (components.length === 0 ||
      cameras.length > 0))
      components.push(built.value);
    if (!built.success) failure = built;
    if (failure !== null || cameras.length === 0) break;
    for (const view of cameras) open.delete(view);
  }
  const [main, ...others]: IAutoMovieRecoveryCameraSceneEstimate[] = components.sort(
    (
      one: IAutoMovieRecoveryCameraSceneEstimate,
      other: IAutoMovieRecoveryCameraSceneEstimate,
    ): number =>
      other.registeredViews.length - one.registeredViews.length || other.landmarks.length - one.landmarks.length,
  );
  if (main === undefined) return { ...failure!, value: null };
  main.others = others;
  return failure === null
    ? { success: true, value: main }
    : { ...failure, value: main };
}
