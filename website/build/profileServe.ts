import { BakedTake, FILM_FPS, type IPlaygroundComposition, type IPlaygroundRefusal, type ITake, SCENE_FPS } from "@automovie/gallery";
import {
  checkSceneTakes,
  compareTakeRates,
  countPreparationWork,
  sceneChecks,
  sceneCoverage,
} from "@automovie/gallery/checks";
import { TakeCompute } from "@automovie/gallery/compute";
import type { IAutoMovieError, IAutoMoviePerformanceReader, IAutoMoviePreparationHost } from "@automovie/interface";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import { createHash } from "node:crypto";

import { type IProfileEntityPlan, ProfileEntityRefusal } from "./profileEntityFixtures";
import { type IProfileObserver, profilePlacements } from "./profilePlacements";
import type {
  IProfileCase,
  IProfileCheck,
  IProfileCheckpoint,
  IProfileResult,
  IProfileStage,
  IProfileTimed,
  IProfileTiming,
} from "./profileTypes.mjs";

// The standard build substitutes undefined and emits no observer.
declare const PROFILE_WORK: typeof import("./profileWork").PROFILE_WORK | undefined;

/** A selectable case with the input to measure. */
export interface IProfileJob extends IProfileCase {
  composition: IPlaygroundComposition | null;
  prepare?: () => IProfileEntityPlan | Promise<IProfileEntityPlan>;
  /** The published take the scene checks judge, for a played scene. */
  take?: checkSceneTakes.ITakeJob;
}

/** Drop arbitrary values and keep the origin and remedy of a located finding. */
function locate({
  kind, act, performer, instance, axis, feasible, fix,
}: NonNullable<IProfileResult["refusal"]>): NonNullable<IProfileResult["refusal"]> {
  return { kind, act, performer, instance, axis, feasible, fix };
}

/** Map any SDK finding (motion, compiler, archetype, etc.) to a located refusal. */
function locateError(error: IAutoMovieError): NonNullable<IProfileResult["refusal"]> {
  return {
    kind: error.kind,
    performer: error.domain === "motion" ? error.performer : error.location?.subject ?? "",
    act: error.domain === "motion"
      ? error.act
      : error.location?.act ?? (error.domain === "compiler" ? error.producer : ""),
    instance: error.domain === "motion" ? error.instance : error.location?.instance ?? 0,
    axis: error.domain === "motion" || error.domain === "archetype" ? error.axis : error.path,
    feasible: "feasible" in error && error.feasible !== undefined ? error.feasible : null,
    fix: error.fix,
  };
}

function enter(stage: IProfileStage["stage"]): void {
  PROFILE_WORK?.stage(stage);
  process.send!({ stage, enteredMs: Number(process.hrtime.bigint()) / 1e6 } satisfies IProfileStage);
}

/** Apply the same film clock to a direct SDK read and a packed gallery take. */
function completed(
  start: number,
  durationSeconds: number,
  frames: number,
  phases: Pick<IProfileTiming, "preparationMs" | "samplingMs" | "packingMs">,
): IProfileResult {
  const timing: IProfileTiming = {
    ...phases, frames, durationSeconds,
    msPerFrame: phases.samplingMs / frames,
    preparationToFilm: durationSeconds > 0 ? phases.preparationMs / (1000 * durationSeconds) : null,
  };
  const slow: boolean = timing.msPerFrame > 1000 / FILM_FPS ||
    (durationSeconds > 0 && phases.preparationMs + phases.samplingMs > 1000 * durationSeconds);
  return { status: slow ? "slow" : "measured", elapsedMs: performance.now() - start, timing };
}

/** Measure a direct SDK fixture over the same inclusive frame grid as TakeCompute. */
async function direct(prepare: NonNullable<IProfileJob["prepare"]>): Promise<IProfileResult> {
  enter("preparation");
  const start: number = performance.now();
  const plan: IProfileEntityPlan = await prepare();
  const preparationMs: number = performance.now() - start;
  if (!Number.isFinite(plan.duration) || plan.duration < 0)
    throw new Error("Invalid SDK duration " + plan.duration);
  const last: number = AutoMovieRenderFrameGrid.last(plan.duration, FILM_FPS);
  enter("recording");
  const sampling: number = performance.now();
  for (let frame: number = 0; frame <= last; ++frame)
    plan.read(AutoMovieRenderFrameGrid.time(frame, plan.duration, FILM_FPS));
  return completed(start, plan.duration, last + 1, {
    preparationMs, samplingMs: performance.now() - sampling, packingMs: null,
  });
}

/**
 * Compare preparation and sampling to the film clock, excluding track packing.
 * `placed` reads the placements observed so far, which end with the timing.
 */
async function measure(
  job: IProfileJob,
  placed: () => Pick<IProfileResult, "placements">,
): Promise<IProfileResult> {
  const start: number = performance.now();
  try {
    if (job.prepare) return await direct(job.prepare);
    const composition: IPlaygroundComposition = job.composition!;
    let phases: Pick<IProfileTiming, "preparationMs" | "samplingMs" | "packingMs"> | undefined;
    let built: IAutoMoviePerformanceReader | undefined;
    const prepared: TakeCompute.IPrepared = TakeCompute.prepare(
      composition,
      (human: IAutoMoviePerformanceReader | undefined, preparationMs: number, samplingMs: number, packingMs: number): void => {
        built = human;
        phases = { preparationMs, samplingMs, packingMs };
      },
      undefined,
      enter,
    );
    const take: ITake | IPlaygroundRefusal = prepared.record(FILM_FPS);
    const elapsedMs: number = performance.now() - start;
    if (!("track" in take))
      return {
        status: take.kind === "error" ? "error" : "refused",
        elapsedMs,
        timing: null,
        reason: take.stack ?? take.kind + ": " + take.message,
        ...(take.kind === "error" ? {} : { refusal: locate(take) }),
      };
    if (!phases || !take.track.frames)
      return { status: "error", elapsedMs, timing: null, reason: "Missing stage timings or frames" };
    const result: IProfileResult = completed(start, take.duration, take.track.frames, phases);
    result.digest = createHash("sha256").update(BakedTake.encode(take)).digest("hex");
    // Diagnostic runs count every wrapped call, so they report no check.
    if (job.take === undefined || PROFILE_WORK !== undefined) return result;
    Object.assign(result, placed());
    // The parent keeps the timing if the deadline stops the check.
    process.send!({
      timed: result, fps: SCENE_FPS, readers: sceneCoverage.readers(job.take).length,
    } satisfies IProfileTimed);
    result.check = judge(job.take, composition, prepared, take, built);
    return result;
  } catch (error: unknown) {
    if (error instanceof ProfileEntityRefusal) {
      const first: IAutoMovieError | undefined = error.findings.find(
        (finding: IAutoMovieError): boolean => !(finding.domain === "motion" && finding.causedBy !== undefined),
      ) ?? error.findings[0];
      return {
        status: "refused", elapsedMs: performance.now() - start, timing: null, reason: error.message,
        ...(first !== undefined && { refusal: locateError(first) }),
      };
    }
    return {
      status: "error", elapsedMs: performance.now() - start, timing: null,
      reason: error instanceof Error ? error.stack ?? error.message : String(error),
    };
  }
}

/**
 * Record the timed preparation again at the scene rate and judge it as the
 * scene checks do: the same composition, rate, admission and readers. Use the
 * recording only if it equals the film take at every second they share and
 * prepared nothing.
 */
function judge(
  job: checkSceneTakes.ITakeJob,
  composition: IPlaygroundComposition,
  prepared: TakeCompute.IPrepared,
  film: ITake,
  built: IAutoMoviePerformanceReader | undefined,
): IProfileCheck {
  const start: number = performance.now();
  const readers: number = sceneCoverage.readers(job).length;
  const counted = countPreparationWork((): ITake | IPlaygroundRefusal => prepared.record(SCENE_FPS));
  const reprepared: number = counted.actions +
    Object.values(counted.phases).reduce((sum: number, count: number | undefined): number => sum + (count ?? 0), 0);
  const scene: ITake | IPlaygroundRefusal | undefined = counted.value;
  const comparison: compareTakeRates.IComparison = scene !== undefined && "track" in scene
    ? compareTakeRates(film, scene)
    : { compared: 0, mismatches: 0 };
  let failure: string | null;
  try {
    failure = scene === undefined
      ? "the scene rate recording stopped"
      : sceneChecks.judge(job, checkSceneTakes.prepareAdmission(composition, scene, built)(job));
  } catch (error: unknown) {
    failure = sceneChecks.reason(error);
  }
  return {
    fps: SCENE_FPS,
    readers,
    verdict: failure !== null ? "failed" : readers === 0 ? "unread" : "passed",
    ...(failure === null ? {} : { failure }),
    compared: comparison.compared,
    mismatches: comparison.mismatches,
    ...(comparison.first === undefined ? {} : { firstMismatch: comparison.first }),
    reprepared,
    elapsedMs: performance.now() - start,
  };
}

/** Announce the cases without their inputs, then measure each requested index. */
export function serveProfile(jobs: IProfileJob[]): void {
  process.send!(jobs.map(({ composition: _composition, prepare: _prepare, take: _take, ...item }: IProfileJob): IProfileCase => item));
  process.on("message", async (index: number): Promise<void> => {
    const host: IAutoMoviePreparationHost = globalThis as IAutoMoviePreparationHost;
    const previous: IAutoMoviePreparationHost["__automovieMotionProgress"] = host.__automovieMotionProgress;
    const previousPhase = host.__automovieMotionPhase;
    const previousDiagnosis = host.__automovieMotionDiagnosis;
    const outcomes = new Map<string, "admitted" | "unresolved" | "infeasible" | "blocked">();
    host.__automovieMotionDiagnosis = (id, rows) => {
      previousDiagnosis?.(id, rows);
      for (const row of rows) {
        if (row.ordinal === undefined) continue;
        outcomes.set(JSON.stringify([id, row.performer, row.ordinal]), row.status);
      }
    };
    const { observe, phase, completed }: IProfileObserver = profilePlacements(
      (checkpoint: IProfileCheckpoint): void => {
        process.send!(checkpoint);
      },
    );
    PROFILE_WORK?.start(jobs[index]!.id);
    host.__automovieMotionPhase = PROFILE_WORK?.listenPhase(phase) ?? phase;
    host.__automovieMotionProgress = PROFILE_WORK?.listen(observe) ?? observe;
    const placed = (): Pick<IProfileResult, "placements"> =>
      completed.count || completed.phases !== undefined ? { placements: { ...completed } } : {};
    try {
      const result: IProfileResult = await measure(jobs[index]!, placed);
      // A checked take already holds the placements of its timing alone.
      if (result.check === undefined) Object.assign(result, placed());
      if (outcomes.size) {
        const counts = { admitted: 0, unresolved: 0, infeasible: 0, blocked: 0 };
        for (const status of outcomes.values()) ++counts[status];
        result.actionOutcomes = counts;
      }
      PROFILE_WORK?.finish(result);
      process.send!(result);
    } finally {
      if (previousDiagnosis) host.__automovieMotionDiagnosis = previousDiagnosis;
      else delete host.__automovieMotionDiagnosis;
      if (previousPhase) host.__automovieMotionPhase = previousPhase;
      else delete host.__automovieMotionPhase;
      if (previous) host.__automovieMotionProgress = previous;
      else delete host.__automovieMotionProgress;
    }
  });
}
