import assert from "node:assert/strict";
import { test } from "vitest";

import type { MotionUsage } from "../motions/MotionUsage";
import { SCENES } from "@automovie/gallery";
import type { IScene } from "@automovie/gallery";
import { BakeJobs } from "./BakeJobs";
import type { IBakeJob } from "./IBakeJob";

/** An invented trial of an act after as many actions as `lead` names. */
function tried(name: string, lead: readonly string[], unstaged: boolean): MotionUsage.ITrial {
  return {
    label: "Try it alone",
    alone: true,
    scene: null,
    composition: {
      version: 3,
      seed: "try",
      performers: [{
        subject: "a", body: "m1", x: 0, z: 0, yaw: 0, proficiency: "trained",
        actions: [...lead, name].map((action: string) => ({ name: action, params: {} })),
      }],
      mutuals: [],
    },
    act: { subject: "a", index: lead.length },
    unstaged,
  };
}

const TRIALS: Readonly<Record<string, MotionUsage.ITrial | null>> = {
  copied: tried("copied", ["wait"], true),
  staged: tried("staged", ["wait", "kneelDown"], false),
  opener: tried("opener", [], false),
  paired: { ...tried("paired", [], false), alone: false, scene: "a-shared-scene", act: null },
  planned: null,
};

void test("a motion tried alone bakes once, and one tried in a scene or nowhere does not", () => {
  const jobs: IBakeJob[] = BakeJobs.motions(
    [...Object.keys(TRIALS), "copied"],
    (name: string): MotionUsage.ITrial | null => TRIALS[name]!,
  );
  assert.deepEqual(
    jobs.map(({ kind, id, act }: IBakeJob) => ({ kind, id, act })),
    [
      { kind: "motion", id: "copied", act: { subject: "a", index: 1 } },
      { kind: "motion", id: "staged", act: { subject: "a", index: 2 } },
      { kind: "motion", id: "opener", act: { subject: "a", index: 0 } },
    ],
  );
  for (const job of jobs) assert.equal(job.composition, TRIALS[job.id]!.composition);
});

void test("only an act without a staged entry leaves a refused base to its scene", () => {
  const [copied, staged]: IBakeJob[] = BakeJobs.motions(
    ["copied", "staged"],
    (name: string): MotionUsage.ITrial | null => TRIALS[name]!,
  );
  assert.ok(copied && staged);
  assert.equal(BakeJobs.needsScene(copied, "base"), true);
  assert.equal(BakeJobs.needsScene(copied, "range"), false);
  assert.equal(BakeJobs.needsScene(staged, "base"), false);
});

void test("the bake takes every shown scene that plays, whole, and no other", () => {
  const baked: IBakeJob[] = BakeJobs.list().filter((job: IBakeJob): boolean => job.kind === "scene");
  const shown: IScene[] = SCENES.filter(
    (scene: IScene): boolean => scene.composition !== null && scene.hidden !== true,
  );
  assert.ok(shown.length > 0, "the catalog shows a composed scene");
  assert.deepEqual(baked.map(({ id }: IBakeJob): string => id), shown.map(({ id }) => id));
  assert.ok(baked.every((job: IBakeJob): boolean => job.act === null && !BakeJobs.needsScene(job, "base")));
  assert.deepEqual(
    BakeJobs.scenes([
      { ...shown[0]!, hidden: true },
      { ...shown[0]!, composition: null },
    ]),
    [],
    "a hidden or planned scene stays out of the bake",
  );
});
