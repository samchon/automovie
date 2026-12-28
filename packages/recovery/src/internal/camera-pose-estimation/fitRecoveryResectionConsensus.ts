import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieResult,
} from "@automovie/interface";
import type {
  AutoMovieRecoveryBudgetCallback,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionAlternative,
  IAutoMovieRecoveryResectionConsensus,
  IAutoMovieRecoveryResectionRefinement,
  IAutoMovieRecoveryResectionScore,
  IAutoMovieRecoveryResectionTrace,
} from "../contracts";

import {
  requiredRecoveryCameraTrials,
} from "../image-calibration/requiredRecoveryCameraTrials";
import {
  sampleRecoveryCameraIndices,
} from "../image-calibration/sampleRecoveryCameraIndices";
import type { IRecoveryLeastSquaresRules } from "../least-squares/IRecoveryLeastSquaresRules";
import { RECOVERY_LEAST_SQUARES_RULES } from "../least-squares/RECOVERY_LEAST_SQUARES_RULES";
import type { RecoverySolverRefusal } from "../operation-results/RecoverySolverRefusal";
import { readRecoverySolverRefusal } from "../operation-results/readRecoverySolverRefusal";
import { createRecoveryPixelRay } from "./createRecoveryPixelRay";
import { fitRecoveryResectionDesign } from "./fitRecoveryResectionDesign";
import { refineRecoveryResection } from "./refineRecoveryResection";
import { ruleRecoveryHypothesis } from "./ruleRecoveryHypothesis";
import { scoreRecoveryResection } from "./scoreRecoveryResection";
import { solveRecoveryThreePointPose } from "./solveRecoveryThreePointPose";

/**
 * Register one calibrated view against distinct existing landmarks in their
 * map gauge.
 *
 * Every draw takes three points, the fewest that fix a calibrated camera, and
 * keeps the one of their poses that explains the whole population best. A pose
 * that beats the best so far is refined on its support. The winner is refitted
 * until its support no longer changes or an earlier support returns.
 *
 * A flat or distant set can have a second pose that explains it almost as well.
 * The other minima of the final support are therefore followed as well: the best
 * one is returned, and those that also meet the policy are its alternatives.
 */
export function fitRecoveryResectionConsensus(
  points: readonly (readonly [number, number, number])[],
  pixels: readonly (readonly [number, number])[],
  intrinsic: readonly number[],
  inverse: readonly number[],
  policy: IAutoMovieRecoveryCameraMapPolicy,
  budget: IAutoMovieRecoveryCameraMapBudget,
  checkpoint: AutoMovieRecoveryBudgetCallback.Checkpoint,
  onProposal: AutoMovieRecoveryBudgetCallback.Checkpoint = (): undefined => undefined,
  onTrace?: ((event: IAutoMovieRecoveryResectionTrace) => void) | undefined,
  trialRules: typeof ruleRecoveryHypothesis = ruleRecoveryHypothesis,
): IAutoMovieResult<IAutoMovieRecoveryResectionConsensus, IAutoMovieRecoveryError.ICancelled> {
  if (points.length !== pixels.length)
    throw new Error("camera-map: paired resection population required");
  const emit: ((event: IAutoMovieRecoveryResectionTrace) => void) | undefined =
    onTrace
      ? (event: IAutoMovieRecoveryResectionTrace): void =>
          onTrace(structuredClone(event))
      : undefined;
  const rays: AutoMovieVector3Tuple[] = pixels.map(
    (pixel: readonly [number, number]): AutoMovieVector3Tuple =>
      createRecoveryPixelRay(inverse, pixel),
  );
  let trials: number = 0,
    localRefinements: number = 0,
    numericalRefusals: number = 0,
    finalRefits: number = 0,
    required: number = Infinity;
  let best: ICandidate | null = null;
  let alternatives: IAutoMovieRecoveryResectionAlternative[] | null = null;

  const projectedPixel: AutoMovieVector2Tuple = [0, 0];

  function score(
    pose: IAutoMovieRecoveryMapPose,
  ): IAutoMovieRecoveryResectionScore {
    return scoreRecoveryResection(
      pose,
      points,
      pixels,
      intrinsic,
      policy.maximumReprojectionErrorPx,
      projectedPixel,
    );
  }
  /** The sentence of a stopped solve. Every other error stays thrown. */
  function explain(error: unknown): string {
    const refusal: RecoverySolverRefusal | null = readRecoverySolverRefusal(
      error,
    );
    if (refusal === null) throw error;
    numericalRefusals++;
    return refusal.message;
  }
  function refine(
    pose: IAutoMovieRecoveryMapPose,
    indices: readonly number[],
    rules: IRecoveryLeastSquaresRules,
  ): { fit: IAutoMovieRecoveryResectionRefinement.IResult | null; error: string | null } {
    // Checkpoints stay outside speculative numerical catches.
    try {
      const fit: IAutoMovieRecoveryResectionRefinement.IResult = refineRecoveryResection(
        pose,
        indices.map(
          (at: number): readonly [number, number, number] => points[at]!,
        ),
        indices.map((at: number): readonly [number, number] => pixels[at]!),
        intrinsic,
        policy,
        budget,
        (): void => {},
        rules,
      );
      return { fit, error: null };
    } catch (error: unknown) {
      return { fit: null, error: explain(error) };
    }
  }
  function qualifies({ indices }: IAutoMovieRecoveryResectionScore): boolean {
    return (
      indices.length >= policy.minimumResectionInliers &&
      indices.length / points.length >= policy.minimumResectionInlierFraction
    );
  }
  function finish(
    refusalReasons: string[],
  ): IAutoMovieRecoveryResectionConsensus {
    return {
      pose: refusalReasons.length === 0 ? best!.pose : null,
      indices: best?.score.indices ?? [],
      trials,
      requiredTrials: required !== Infinity ? required : null,
      localRefinements,
      numericalRefusals,
      finalRefits,
      stable: best?.stable ?? false,
      alternatives,
      refusalReasons,
      refinement: best?.refinement ?? null,
    };
  }
  function refuse(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.ICancelled>,
  ): IAutoMovieResult.IFailure<IAutoMovieRecoveryResectionConsensus, IAutoMovieRecoveryError.ICancelled> {
    return {
      ...failure,
      value: finish(failure.errors.map(({ reason }): string => reason)),
    };
  }
  /** Refit on the own support until it stays, or until an earlier one returns. */
  function settle(
    start: Pick<ICandidate, "pose" | "score">,
  ): ICandidate | IAutoMovieResult.IFailure<null, IAutoMovieRecoveryError.ICancelled> {
    const seen: Set<string> = new Set();
    let at: ICandidate = { ...start, refinement: null, stable: false };
    while (at.score.indices.length > SAMPLE_SIZE) {
      const support: string = at.score.indices.join();
      if (seen.has(support)) break;
      seen.add(support);
      const starting: ReturnType<typeof checkpoint> = checkpoint();
      if (starting?.success === false) return starting;
      finalRefits++;
      const before: ICandidate = at;
      const { fit, error } = refine(
        before.pose,
        before.score.indices,
        RECOVERY_LEAST_SQUARES_RULES,
      );
      if (fit !== null) {
        const completed: ReturnType<typeof checkpoint> = checkpoint();
        if (completed?.success === false) return completed;
        if (fit.converged) {
          const next: IAutoMovieRecoveryResectionScore = score(fit.pose);
          at =
            { pose: fit.pose, score: next, refinement: fit, stable: next.indices.join() === support };
        } else at = { ...before, refinement: fit };
      }
      const moved: boolean = fit?.converged === true;
      emit?.({
        phase: "final-refit",
        index: finalRefits - 1,
        sample: before.score.indices,
        design: null,
        error,
        beforePose: before.pose,
        before: before.score,
        refinementAttempted: true,
        refinement: fit,
        afterPose: moved ? at.pose : null,
        after: moved ? at.score : null,
        stable: moved ? at.stable : null,
      });
      if (!moved || at.stable) break;
    }
    return at;
  }

  while (
    points.length >= SAMPLE_SIZE &&
    trials < budget.maxResectionTrials &&
    (trials < budget.minimumResectionTrials || trials < required)
  ) {
    const polled: ReturnType<typeof checkpoint> = checkpoint();
    if (polled?.success === false) return refuse(polled);
    const proposed: ReturnType<typeof onProposal> = onProposal();
    if (proposed?.success === false) return refuse(proposed);
    const sample: number[] = sampleRecoveryCameraIndices(
      points.length,
      SAMPLE_SIZE,
      policy.samplingSeed,
      0x504e5052,
      trials++,
    );
    const poses: IAutoMovieRecoveryMapPose[] = solveRecoveryThreePointPose(
      sample.map((at: number): Readonly<AutoMovieVector3Tuple> => rays[at]!),
      sample.map((at: number): Readonly<AutoMovieVector3Tuple> => points[at]!),
    );
    let drawn: Pick<ICandidate, "pose" | "score"> | null = null;
    for (const pose of poses) {
      const measured: IAutoMovieRecoveryResectionScore = score(pose);
      if (drawn === null || excels(measured, drawn.score))
        drawn = { pose, score: measured };
    }
    if (drawn === null) {
      numericalRefusals++;
      emit?.({
        phase: "proposal",
        index: trials - 1,
        sample,
        design: { stage: "search" },
        error: "camera-resection: no pose sees the sampled points along their rays",
        beforePose: null,
        before: null,
        refinementAttempted: false,
        refinement: null,
        afterPose: null,
        after: null,
        stable: null,
      });
      continue;
    }
    let candidate: Pick<ICandidate, "pose" | "score"> = drawn;
    let local: ReturnType<typeof refine> = { fit: null, error: null };
    const refinementAttempted: boolean =
      drawn.score.indices.length > SAMPLE_SIZE &&
      localRefinements < budget.maxLocalRefinements &&
      (best === null || excels(drawn.score, best.score));
    if (refinementAttempted) {
      localRefinements++;
      const hypothesis: IRecoveryLeastSquaresRules = trialRules(
        policy.maximumReprojectionErrorPx,
        drawn.score.indices.length,
        points.length,
        best?.score.indices.length,
      );
      local = refine(drawn.pose, drawn.score.indices, hypothesis);
      let measured = local.fit?.converged ? score(local.fit.pose) : null;
      if (
        hypothesis !== RECOVERY_LEAST_SQUARES_RULES &&
        local.fit?.termination === "step" &&
        measured !== null && measured.indices.length <= drawn.score.indices.length
      ) {
        local =
          refine(drawn.pose, drawn.score.indices, RECOVERY_LEAST_SQUARES_RULES);
        measured = local.fit?.converged ? score(local.fit.pose) : null;
      }
      const checked: ReturnType<typeof checkpoint> = checkpoint();
      if (checked?.success === false) return refuse(checked);
      if (
        local.fit !== null &&
        measured !== null &&
        excels(measured, drawn.score)
      )
        candidate = { pose: local.fit.pose, score: measured };
    }
    emit?.({
      phase: "proposal",
      index: trials - 1,
      sample,
      design: { stage: "complete", poses },
      error: local.error,
      beforePose: drawn.pose,
      before: drawn.score,
      refinementAttempted,
      refinement: local.fit,
      afterPose: candidate.pose,
      after: candidate.score,
      stable: null,
    });
    if (best === null || excels(candidate.score, best.score)) {
      best = { ...candidate, refinement: null, stable: false };
      required = requiredRecoveryCameraTrials(
        points.length,
        best.score.indices.length,
        SAMPLE_SIZE,
        policy.samplingConfidence,
      );
    }
  }
  if (best !== null) {
    const settled: ReturnType<typeof settle> = settle(best);
    if ("success" in settled) return refuse(settled);
    best = settled;
  }
  if (best !== null && best.stable && qualifies(best.score)) {
    let minima: IAutoMovieRecoveryMapPose[] | null = null;
    try {
      const { pose, alternatives: others } = fitRecoveryResectionDesign(
        best.score.indices.map(
          (at: number): readonly [number, number, number] => points[at]!,
        ),
        best.score.indices.map(
          (at: number): readonly [number, number] => pixels[at]!,
        ),
        inverse,
        policy,
        budget,
      );
      minima =
        [pose, ...others.map((
        other: (typeof others)[number],
      ): IAutoMovieRecoveryMapPose => other.pose)];
    } catch (error: unknown) {
      explain(error);
    }
    if (minima !== null) {
      const accepted: ICandidate[] = [best];
      for (const pose of minima) {
        if (
          accepted.some((other: ICandidate): boolean => matches(other.pose, pose, SAME_START))
        )
          continue;
        const settled: ReturnType<typeof settle> = settle({
          pose,
          score: score(pose),
        });
        if ("success" in settled) return refuse(settled);
        if (
          settled.stable &&
          qualifies(settled.score) &&
          !accepted.some((other: ICandidate): boolean => matches(other.pose, settled.pose, SAME_FIT))
        )
          accepted.push(settled);
      }
      accepted.sort(
        (a: ICandidate, b: ICandidate): number => (excels(a.score, b.score)
          ? -1
          : excels(b.score, a.score)
            ? 1
            : 0),
      );
      best = accepted[0]!;
      alternatives = accepted
        .slice(1)
        .map((other: ICandidate): IAutoMovieRecoveryResectionAlternative => ({ pose: other.pose, score: other.score }));
    }
  }
  const support: IAutoMovieRecoveryResectionScore = best?.score ??
    { indices: [], cost: Infinity };
  required = requiredRecoveryCameraTrials(
    points.length,
    support.indices.length,
    SAMPLE_SIZE,
    policy.samplingConfidence,
  );
  const refusalReasons: string[] = [];
  if (!qualifies(support))
    refusalReasons.push("insufficient-resection-support");
  if (best === null) refusalReasons.push("no-resection-initializer");
  if (!best?.stable) refusalReasons.push("unstable-resection-support");
  if (!best?.refinement?.converged)
    refusalReasons.push("resection-not-converged");
  // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
  if (
    required === Infinity ||
    trials < Math.max(required, budget.minimumResectionTrials)
  )
    refusalReasons.push("resection-trial-target-not-met");
  return { success: true, value: finish(refusalReasons) };
}

/** Whether a score explains more points, or as many at less cost. */
function excels(
  a: IAutoMovieRecoveryResectionScore,
  b: IAutoMovieRecoveryResectionScore,
): boolean {
  return a.indices.length > b.indices.length ||
    (a.indices.length === b.indices.length &&
    a.cost < b.cost);
}

/** Whether two poses turn the camera alike within a tolerance in radians. */
function matches(
  a: IAutoMovieRecoveryMapPose,
  b: IAutoMovieRecoveryMapPose,
  tolerance: number,
): boolean {
  let distance: number = 0;
  for (let at: number = 0; at < a.rotation.length; ++at)
    distance = AutoMovieGeometryMath.hypot(
      distance,
      a.rotation[at]! - b.rotation[at]!,
    );
  return distance <= tolerance;
}

/** Three pairs of a world point and a pixel fix the six unknowns of a pose. */
const SAMPLE_SIZE: number = 3;

/**
 * The square root of the step tolerance: two searches that end at one minimum
 * differ by less, because the cost is flat to second order around it.
 */
const SAME_FIT: number = Math.sqrt(RECOVERY_LEAST_SQUARES_RULES.step);

/** A start is skipped only when it is a fit that was already reached. */
const SAME_START: number = RECOVERY_LEAST_SQUARES_RULES.step;

/** A pose with what it explains and how its last refit ended. */
interface ICandidate {
  readonly pose: IAutoMovieRecoveryMapPose;
  readonly score: IAutoMovieRecoveryResectionScore;
  readonly refinement: IAutoMovieRecoveryResectionRefinement.IResult | null;
  readonly stable: boolean;
}
