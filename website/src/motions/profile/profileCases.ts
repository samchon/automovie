import {
  sceneTrajectoryBuilder,
  FILM_FPS,
  type IPlaygroundComposition,
  SCENES,
  SceneTake,
  unstagedMotions,
} from "@automovie/gallery";
import { type checkSceneTakes, motionFixtures, sceneChecks } from "@automovie/gallery/checks";
import { MotionInventory, PlaygroundChain } from "@automovie/gallery/compute";

import { MotionUsage } from "../MotionUsage";
import { digestSceneComposition } from "../../scenes/internal/scene-take-key/digestSceneComposition";
import { profileCompilerFixtures } from "./profileCompilerFixtures";
import { profileEntityFixtures } from "./profileEntityFixtures";
import { profileHumanFixtures, profileHumanPlans } from "./human";
import { humanPlan } from "./human/stage";
import { profileActingFixtures } from "./profileActingFixtures";
import { profileActivityFixtures } from "./profileActivityFixtures";
import { profileFixtures } from "./profileFixtures";
import { PROFILE_MOTION_TRACKS } from "./PROFILE_MOTION_TRACKS";
import { profileMotionTracks } from "./profileMotionTracks";
import { type IProfileJob, serveProfile } from "./profileServe";
import { profileSportPlans } from "./profileSportPlans";
import type { IProfileCase } from "./profileTypes.mjs";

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
    for (const law of MotionInventory.mutual(mutual.name)?.laws ?? [])
      include(law);
    const parts: ReturnType<typeof PlaygroundChain.parts> =
      PlaygroundChain.parts(mutual, composition.objects ?? []);
    if (parts.success)
      for (const part of parts.value) include(part.act.name);
  }
  const entity: IPlaygroundComposition.IEntityMotion | undefined = composition.entityMotion;
  for (const row of [...(entity?.movements ?? []), ...(entity?.fractures ?? []), ...(entity?.water ?? [])])
    found.add(row.name);
  if (entity?.cloth) found.add(entity.cloth.name);
  for (const object of composition.objects ?? []) {
    if (object.trajectory) {
      // The case itself reports an object that nothing can drive, when it is prepared.
      const driver = sceneTrajectoryBuilder(object);
      if (driver.success) found.add(driver.value);
    }
    if (object.sheath) found.add("AutoMovieMotionProp.sheathe");
    if (object.worn && "hip" in object.worn && object.worn.hip !== undefined)
      found.add("AutoMovieMotionProp.hang");
  }
  return { motions: [...found], actionCount };
}

/**
 * Use the published trials and every take, including hidden and refused scenes.
 *
 * @todo Waits for `motions` to publish the cases it plays every action with, and
 *   a case for each motion that is no human act. Then the scenes and those cases
 *   are the only two sources, the fixtures beside this file go, and a motion
 *   without a case fails in its own package.
 */
function inventory(): IProfileJob[] {
  const jobs: IProfileJob[] = [];
  const covered: Set<string> = new Set();
  const canonical: Map<string, string> = new Map();
  for (const [owner, members] of Object.entries(MotionInventory.PUBLIC_NAMES))
    for (const [member, name] of Object.entries<string>(members))
      canonical.set(owner + "." + member, name);
  // The scene checks judge each take of these scenes after its timing.
  const played: Set<string> = new Set(sceneChecks.PLAYED);
  function add(id: string, composition: IPlaygroundComposition, take?: checkSceneTakes.ITakeJob): void {
    const { motions, actionCount } = names(composition, canonical);
    for (const name of motions) covered.add(name);
    jobs.push({
      id, motions, actionCount, composition,
      compositionDigest: digestSceneComposition(composition),
      fps: FILM_FPS,
      ...(take === undefined ? {} : { played: true as const, take }),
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
      add(
        "scene:" + scene.id + ":" + index,
        SceneTake.apply(scene.composition, take),
        played.has(scene.id) ? { id: scene.id, index, label: take.label } : undefined,
      );
  }
  for (const name of MotionInventory.templates.keys()) {
    const trial: MotionUsage.ITrial | null = MotionUsage.trial(name);
    if (trial?.alone) add("trial:" + name, trial.composition);
  }
  // Keep a staged entry independent of the site's unmodified standalone trial.
  for (const [name, composition] of profileFixtures())
    add("fixture:" + name, composition);
  for (const [name, composition] of profileActingFixtures())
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
  // The gallery's own staging of an action; one with props needs them built beside the performers.
  for (const [id, { performers, props }] of motionFixtures()) {
    const composition: IPlaygroundComposition = { version: 3, seed: id, performers, mutuals: [] };
    if (!props.length) {
      add("motion:" + id, composition);
      continue;
    }
    const { motions, actionCount } = names(composition, canonical);
    for (const name of motions) covered.add(name);
    jobs.push({
      id: "motion:" + id, motions, actionCount, fps: FILM_FPS, composition: null,
      prepare: humanPlan(performers, props).prepare,
    });
  }
  for (const [id, prepare] of profileEntityFixtures()) {
    const name: string = id.split(":", 1)[0]!;
    covered.add(name);
    jobs.push({ id: "entity:" + id, motions: [name], fps: FILM_FPS, composition: null, prepare });
  }
  // Keep each shared SDK workload inside one preparation and sampling clock.
  function sdk(id: string, motions: readonly string[], prepare: NonNullable<IProfileJob["prepare"]>, actionCount?: number): void {
    for (const name of motions) covered.add(name);
    jobs.push({
      id, motions: [...motions], fps: FILM_FPS, composition: null, prepare,
      ...(actionCount === undefined ? {} : { actionCount }),
    });
  }
  sdk("archive:walk", PROFILE_MOTION_TRACKS, profileMotionTracks);
  for (const { id, motions, prepare, actionCount } of profileCompilerFixtures)
    sdk(id, motions, prepare, actionCount);
  const unstaged: ReadonlySet<string> = new Set(unstagedMotions(SCENES));
  for (const name of [
    ...MotionInventory.templates.keys(),
    ...Object.keys(MotionInventory.mutuals).map((key: string): string => "mutual:" + key),
    ...unstaged,
  ])
    if (!covered.has(name))
      jobs.push({
        id: "missing:" + name,
        motions: [name],
        gap: unstaged.has(name) ? "unstaged-law" : "fixture",
        missing: "Needs an executable fixture for " +
          (MotionInventory.templates.get(name)?.source.expression ?? name),
        composition: null,
      });
  return jobs;
}

serveProfile(inventory());
