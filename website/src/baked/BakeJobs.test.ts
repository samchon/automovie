import assert from "node:assert/strict";
import { test } from "node:test";

import { MotionUsage } from "../motions/MotionUsage";
import { SCENE_FPS } from "../scenes/SCENE_FPS";
import { TakeCompute } from "../takes/package/TakeCompute";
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
  const made: ReturnType<typeof TakeCompute.take> = TakeCompute.take(
    shift.composition,
    SCENE_FPS,
  );
  assert.ok(!("track" in made) && made.kind === "base", "shift refuses a standing entry");
  assert.equal(BakeJobs.needsScene(shift, made.kind), true);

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
