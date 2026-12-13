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
import { parentPort } from "node:worker_threads";

import { MotionUsage } from "../src/motions/MotionUsage";
import { profileFixtures } from "./profileFixtures";
import type { IProfileCase, IProfileResult, IProfileStage, IProfileTiming } from "./profileTypes.mjs";

interface IJob extends IProfileCase {
  composition: IPlaygroundComposition | null;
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
    jobs.push({ id, motions, actionCount, composition });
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

/** Compare preparation and sampling to the film clock, excluding track packing. */
function measure(composition: IPlaygroundComposition): IProfileResult {
  const start: number = performance.now();
  try {
    let phases: Pick<IProfileTiming, "preparationMs" | "samplingMs" | "packingMs"> | undefined;
    const take: ITake | IPlaygroundRefusal = TakeCompute.take(
      composition,
      FILM_FPS,
      (_: AutoMovieMotionHumanPerformance | undefined, preparationMs: number, samplingMs: number, packingMs: number): void => {
        phases = { preparationMs, samplingMs, packingMs };
      },
      undefined,
      (stage: IProfileStage["stage"]): void => {
        parentPort!.postMessage({ stage, enteredMs: performance.now() } satisfies IProfileStage);
      },
    );
    const elapsedMs: number = performance.now() - start;
    if (!("track" in take))
      return {
        status: take.kind === "error" ? "error" : "refused",
        elapsedMs,
        timing: null,
        reason: take.stack ?? take.kind + ": " + take.message,
      };
    if (!phases || !take.track.frames)
      return { status: "error", elapsedMs, timing: null, reason: "Missing stage timings or frames" };
    const timing: IProfileTiming = {
      ...phases,
      frames: take.track.frames,
      durationSeconds: take.duration,
      msPerFrame: phases.samplingMs / take.track.frames,
      preparationToFilm: take.duration > 0 ? phases.preparationMs / (1000 * take.duration) : null,
    };
    const slow: boolean = timing.msPerFrame > 1000 / FILM_FPS ||
      (take.duration > 0 && phases.preparationMs + phases.samplingMs > 1000 * take.duration);
    return { status: slow ? "slow" : "measured", elapsedMs, timing };
  } catch (error: unknown) {
    return {
      status: "error", elapsedMs: performance.now() - start, timing: null,
      reason: error instanceof Error ? error.stack ?? error.message : String(error),
    };
  }
}

const jobs: IJob[] = inventory();
parentPort!.postMessage(jobs.map(({ composition: _composition, ...item }: IJob): IProfileCase => item));
parentPort!.on("message", (index: number): void => {
  parentPort!.postMessage(measure(jobs[index]!.composition!));
});
