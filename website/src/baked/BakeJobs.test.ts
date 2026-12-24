import assert from "node:assert/strict";
import { test } from "vitest";

import { MotionUsage } from "../motions/MotionUsage";
import { SCENE_FPS, SCENES } from "@automovie/gallery";
import type { IScene } from "@automovie/gallery";
import { TakeCompute } from "@automovie/gallery/compute";
import { BakeJobs } from "./BakeJobs";
import type { IBakeJob } from "./IBakeJob";

/** The standalone job the bake makes of a motion's trial. */
function job(name: string): IBakeJob {
  const trial: MotionUsage.ITrial | null = MotionUsage.trial(name);
  assert.ok(trial?.alone, `${name} is tried alone`);
  return {
    kind: "motion",
    id: name,
    composition: trial.composition,
    view: "three-quarter",
    from: MotionUsage.OPENING,
  };
}

void test("a seated act's trial from the opening stand plays in its scene", () => {
  const shift: IBakeJob = job("shift");
  // The public trial seats the performer first, so it plays alone.
  const seated: ReturnType<typeof TakeCompute.take> = TakeCompute.take(shift.composition, SCENE_FPS);
  assert.ok("track" in seated, "the seated shift trial plays alone");
  // Without its seat entry and chair, the shift starts standing and refuses.
  const { objects: _chair, ...rest } = shift.composition;
  const standing: IBakeJob = {
    ...shift,
    composition: {
      ...rest,
      performers: rest.performers.map((performer) => ({
        ...performer,
        actions: performer.actions.filter(({ name }): boolean => name !== "seatedTransitionsSit"),
      })),
    },
  };
  const made: ReturnType<typeof TakeCompute.take> = TakeCompute.take(
    standing.composition,
    SCENE_FPS,
  );
  assert.ok(!("track" in made) && made.kind === "base", "shift refuses a standing entry");
  assert.equal(made.act, "shift");
  assert.ok(made.fix.length > 0, "the refusal tells the author how to stage the seat");
  assert.equal(BakeJobs.needsScene(standing, made.kind), false);
  assert.equal(BakeJobs.needsScene({ ...standing, id: "copiedSeatedAct" }, made.kind), true);
  const waitingRoom: IBakeJob | undefined = BakeJobs.list().find(
    ({ kind, id }): boolean => kind === "scene" && id === "waiting-room",
  );
  assert.ok(waitingRoom, "the shift's staged scene has a bake job");
  assert.deepEqual(
    waitingRoom.composition.performers[0]?.actions.slice(0, 3).map(({ name }) => name),
    ["everydaySit", "checkWatch", "shift"],
  );

  // A standing act's copied trial bakes from the same opening stand.
  const checkWatch: ReturnType<typeof TakeCompute.take> = TakeCompute.take(
    job("checkWatch").composition,
    SCENE_FPS,
  );
  assert.ok("track" in checkWatch, "checkWatch plays alone");
});

void test("an authored trial's, a scene's or another kind of refusal stays a refusal", () => {
  const shift: IBakeJob = job("shift");
  assert.equal(BakeJobs.needsScene({ ...shift, id: "getUp" }, "base"), false);
  assert.equal(BakeJobs.needsScene({ ...shift, kind: "scene" }, "base"), false);
  assert.equal(BakeJobs.needsScene(shift, "range"), false);
});

void test("a motion tried alone bakes once, and one tried in a scene or nowhere does not", () => {
  function tried(opening: string, alone: boolean): MotionUsage.ITrial {
    return {
      label: "Try it",
      alone,
      scene: alone ? null : "a-shared-scene",
      composition: {
        version: 3,
        seed: "try",
        performers: [{
          subject: "a", body: "m1", x: 0, z: 0, yaw: 0, proficiency: "trained",
          actions: [{ name: opening, params: {} }],
        }],
        mutuals: [],
      },
    };
  }
  const trials: Readonly<Record<string, MotionUsage.ITrial | null>> = {
    dry: tried("stand", true),
    wet: tried("wet", true),
    paired: tried("stand", false),
    planned: null,
  };
  const jobs: IBakeJob[] = BakeJobs.motions(
    ["dry", "paired", "wet", "planned", "dry"],
    (name: string): MotionUsage.ITrial | null => trials[name]!,
  );
  assert.deepEqual(
    jobs.map(({ kind, id, from }: IBakeJob) => ({ kind, id, from })),
    [
      { kind: "motion", id: "dry", from: MotionUsage.OPENING },
      { kind: "motion", id: "wet", from: 0 },
    ],
  );
  for (const job of jobs) assert.equal(job.composition, trials[job.id]!.composition);
});

void test("the bake takes every shown scene that plays and no other", () => {
  const baked: string[] = BakeJobs.list()
    .filter((job: IBakeJob): boolean => job.kind === "scene")
    .map((job: IBakeJob): string => job.id);
  const shown: IScene[] = SCENES.filter(
    (scene: IScene): boolean => scene.composition !== null && scene.hidden !== true,
  );
  assert.ok(shown.length > 0, "the catalog shows a composed scene");
  assert.deepEqual(baked, shown.map(({ id }) => id));
  assert.deepEqual(
    BakeJobs.scenes([
      { ...shown[0]!, hidden: true },
      { ...shown[0]!, composition: null },
    ]),
    [],
    "a hidden or planned scene stays out of the bake",
  );
});
