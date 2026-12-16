import { FILM_FPS, type IPlaygroundComposition, type IPlaygroundRefusal, type ITake } from "@automovie/gallery";
import { TakeCompute } from "@automovie/gallery/compute";
import type { IAutoMoviePreparationHost } from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { type IProfileEntityPlan, ProfileEntityRefusal } from "./profileEntityFixtures";
import { type IProfileObserver, profilePlacements } from "./profilePlacements";
import type { IProfileCase, IProfileCheckpoint, IProfileResult, IProfileStage, IProfileTiming } from "./profileTypes.mjs";

// The standard build substitutes undefined and emits no observer.
declare const PROFILE_WORK: typeof import("./profileWork").PROFILE_WORK | undefined;
declare const PROFILE_MODE: import("./profileTypes.mjs").ProfileMode;

/** A selectable case with the input to measure. */
export interface IProfileJob extends IProfileCase {
  composition: IPlaygroundComposition | null;
  prepare?: () => IProfileEntityPlan | Promise<IProfileEntityPlan>;
}

/** Drop arbitrary values and keep the origin and remedy of a located finding. */
function locate({
  kind, act, performer, instance, axis, feasible, fix,
}: NonNullable<IProfileResult["refusal"]>): NonNullable<IProfileResult["refusal"]> {
  return { kind, act, performer, instance, axis, feasible, fix };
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

/** Compare preparation and sampling to the film clock, excluding track packing. */
async function measure(job: IProfileJob): Promise<IProfileResult> {
  const start: number = performance.now();
  try {
    if (job.prepare) return await direct(job.prepare);
    const composition: IPlaygroundComposition = job.composition!;
    let phases: Pick<IProfileTiming, "preparationMs" | "samplingMs" | "packingMs"> | undefined;
    const take: ITake | IPlaygroundRefusal = TakeCompute.take(
      composition,
      FILM_FPS,
      (_: AutoMovieMotionHumanPerformance | undefined, preparationMs: number, samplingMs: number, packingMs: number): void => {
        phases = { preparationMs, samplingMs, packingMs };
      },
      undefined,
      enter,
    );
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
    return completed(start, take.duration, take.track.frames, phases);
  } catch (error: unknown) {
    if (error instanceof ProfileEntityRefusal) {
      const first = error.findings[0];
      return {
        status: "refused", elapsedMs: performance.now() - start, timing: null, reason: error.message,
        ...(first?.domain === "motion" && { refusal: locate(first) }),
      };
    }
    return {
      status: "error", elapsedMs: performance.now() - start, timing: null,
      reason: error instanceof Error ? error.stack ?? error.message : String(error),
    };
  }
}

/** Announce the cases without their inputs, then measure each requested index. */
export function serveProfile(jobs: IProfileJob[]): void {
  process.send!(jobs.map(({ composition: _composition, prepare: _prepare, ...item }: IProfileJob): IProfileCase => item));
  process.on("message", async (index: number): Promise<void> => {
    const host: IAutoMoviePreparationHost = globalThis as IAutoMoviePreparationHost;
    const previous: IAutoMoviePreparationHost["__automovieMotionProgress"] = host.__automovieMotionProgress;
    const previousPhase = host.__automovieMotionPhase;
    const { observe, phase, completed }: IProfileObserver = profilePlacements(
      (checkpoint: IProfileCheckpoint): void => {
        process.send!(checkpoint);
      },
    );
    PROFILE_WORK?.start(jobs[index]!.id, PROFILE_MODE);
    host.__automovieMotionPhase = phase;
    host.__automovieMotionProgress = PROFILE_WORK?.listen(observe) ?? observe;
    try {
      const result: IProfileResult = await measure(jobs[index]!);
      if (completed.count || completed.phases !== undefined) result.placements = completed;
      PROFILE_WORK?.finish(result);
      process.send!(result);
    } finally {
      if (previousPhase) host.__automovieMotionPhase = previousPhase;
      else delete host.__automovieMotionPhase;
      if (previous) host.__automovieMotionProgress = previous;
      else delete host.__automovieMotionProgress;
    }
  });
}
