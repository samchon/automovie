import {
  ArchetypeRegistry,
  FILM_FPS,
  type IPlaygroundComposition,
  type IPlaygroundRefusal,
  type ITake,
  SCENES,
  SceneTake,
  UNSTAGED_ENTITY_LAWS,
} from "@automovie/gallery";
import { MotionInventory, PlaygroundChain, TakeCompute } from "@automovie/gallery/compute";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import { AutoMovieRenderFrameGrid } from "@automovie/render";
import { parentPort } from "node:worker_threads";

import { MotionUsage } from "../src/motions/MotionUsage";
import { digestSceneComposition } from "../src/scenes/internal/scene-take-key/digestSceneComposition";
import { type IProfileEntityPlan, ProfileEntityRefusal, profileEntityFixtures } from "./profileEntityFixtures";
import { profileHumanFixtures, profileHumanPlans } from "./profile-human";
import { profileActivityFixtures } from "./profileActivityFixtures";
import { profileFixtures } from "./profileFixtures";
import { profileMotionTracks } from "./profileMotionTracks";
import { profileSportPlans } from "./profileSportPlans";
import type { IProfileCase, IProfileResult, IProfileStage, IProfileTiming } from "./profileTypes.mjs";

interface IJob extends IProfileCase {
  composition: IPlaygroundComposition | null;
  prepare?: () => IProfileEntityPlan | Promise<IProfileEntityPlan>;
}

/** Preserve overlays, mutual actions and object laws when grouping shared takes. */
function names(composition: IPlaygroundComposition, canonical: ReadonlyMap<string, string>): Pick<IProfileCase, "motions" | "actionCount"> {
  const found: Set<string> = new Set();
  let actionCount: number = composition.mutuals.length;
  function include(name: string): void {
    found.add(name);
    const binding: MotionInventory.IBinding | undefined = MotionInventory.templates.get(name);
    if (binding) {
      const original: string | undefined = canonical.get(binding.source.expression);
      if (original) found.add(original);
    }
  }
  function visit(actions: readonly IPlaygroundComposition.IAction[]): void {
    for (const action of actions) {
      ++actionCount;
      include(action.name);
      visit(action.over ?? []);
    }
  }
  for (const performer of composition.performers) visit(performer.actions);
  for (const mutual of composition.mutuals) {
    found.add("mutual:" + mutual.name);
    const parts: ReturnType<typeof PlaygroundChain.parts> =
      PlaygroundChain.parts(mutual, composition.objects ?? []);
    if (parts.success)
      for (const part of parts.value) include(part.act.name);
  }
  const entity: IPlaygroundComposition.IEntityMotion | undefined = composition.entityMotion;
  for (const row of [...(entity?.laws ?? []), ...(entity?.groups ?? []), ...(entity?.water ?? [])])
    found.add(row.name);
  if (entity?.cloth) found.add(entity.cloth.name);
  for (const object of composition.objects ?? []) {
    if (object.trajectory) found.add(ArchetypeRegistry.trajectoryExpression(object.producer));
    if (object.sheath) found.add("AutoMovieMotionProp.sheathe");
    if (object.worn && "hip" in object.worn && object.worn.hip !== undefined)
      found.add("AutoMovieMotionProp.hang");
  }
  return { motions: [...found], actionCount };
}

/** Use the published trials and every take, including hidden and refused scenes. */
function inventory(): IJob[] {
  const jobs: IJob[] = [];
  const covered: Set<string> = new Set();
  const canonical: Map<string, string> = new Map();
  for (const [owner, members] of Object.entries(MotionInventory.PUBLIC_NAMES))
    for (const [member, name] of Object.entries<string>(members))
      canonical.set(owner + "." + member, name);
  function add(id: string, composition: IPlaygroundComposition): void {
    const { motions, actionCount } = names(composition, canonical);
    for (const name of motions) covered.add(name);
    jobs.push({
      id, motions, actionCount, composition,
      compositionDigest: digestSceneComposition(composition),
      fps: FILM_FPS,
    });
  }
  for (const scene of SCENES) {
    if (!scene.composition || !scene.takes.length) {
      jobs.push({
        id: "scene:" + scene.id,
        motions: [],
        gap: scene.planned ? "planned-scene" : "fixture",
        missing: scene.planned
          ? "Planned scene without a composition. Dependencies " + scene.needs.join(", ")
          : "No published take",
        composition: null,
      });
      continue;
    }
    for (const [index, take] of scene.takes.entries())
      add("scene:" + scene.id + ":" + index, SceneTake.apply(scene.composition, take));
  }
  for (const name of MotionInventory.templates.keys()) {
    const trial: MotionUsage.ITrial | null = MotionUsage.trial(name);
    if (trial?.alone) add("trial:" + name, trial.composition);
  }
  // Keep a staged entry independent of the site's unmodified standalone trial.
  for (const [name, composition] of profileFixtures())
    add("fixture:" + name, composition);
  for (const [name, composition] of profileActivityFixtures())
    add("fixture:" + name, composition);
  for (const [name, composition] of profileHumanFixtures())
    add("fixture:" + name, composition);
  for (const group of [profileHumanPlans(), profileSportPlans()])
    for (const [name, { prepare, motions, actionCount }] of group) {
      for (const motion of motions) covered.add(motion);
      jobs.push({ id: "human:" + name, motions, actionCount, fps: FILM_FPS, composition: null, prepare });
    }
  for (const [id, prepare] of profileEntityFixtures()) {
    const name: string = id.split(":", 1)[0]!;
    covered.add(name);
    jobs.push({ id: "entity:" + id, motions: [name], fps: FILM_FPS, composition: null, prepare });
  }
  // One round trip exercises both archive operations on the same samples.
  const tracks: string[] = ["AutoMovieMotionTracks.bake", "AutoMovieMotionTracks.hydrate"];
  for (const name of tracks) covered.add(name);
  jobs.push({
    id: "archive:walk",
    motions: tracks,
    fps: FILM_FPS,
    composition: null,
    prepare: profileMotionTracks,
  });
  for (const name of [
    ...MotionInventory.templates.keys(),
    ...Object.keys(MotionInventory.mutuals).map((key: string): string => "mutual:" + key),
    ...Object.keys(UNSTAGED_ENTITY_LAWS),
  ])
    if (!covered.has(name))
      jobs.push({
        id: "missing:" + name,
        motions: [name],
        gap: UNSTAGED_ENTITY_LAWS[name] ? "unstaged-law" : "fixture",
        missing: UNSTAGED_ENTITY_LAWS[name] ??
          "Needs an executable fixture for " + (MotionInventory.templates.get(name)?.source.expression ?? name),
        composition: null,
      });
  return jobs;
}

/** Drop arbitrary values and keep the origin and remedy of a located finding. */
function locate({
  kind, act, performer, instance, axis, feasible, fix,
}: NonNullable<IProfileResult["refusal"]>): NonNullable<IProfileResult["refusal"]> {
  return { kind, act, performer, instance, axis, feasible, fix };
}

function enter(stage: IProfileStage["stage"]): void {
  parentPort!.postMessage({ stage, enteredMs: performance.now() } satisfies IProfileStage);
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
async function direct(prepare: NonNullable<IJob["prepare"]>): Promise<IProfileResult> {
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
async function measure(job: IJob): Promise<IProfileResult> {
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

const jobs: IJob[] = inventory();
parentPort!.postMessage(jobs.map(({ composition: _composition, prepare: _prepare, ...item }: IJob): IProfileCase => item));
parentPort!.on("message", async (index: number): Promise<void> => {
  parentPort!.postMessage(await measure(jobs[index]!));
});
