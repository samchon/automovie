import { FILM_FPS, SCENES, type IPlaygroundComposition } from "@automovie/gallery";
import { MotionInventory, TakeCompute } from "@automovie/gallery/compute";
import assert from "node:assert/strict";
import { test } from "vitest";

import { MOTION_SOLO_TRIALS } from "./MOTION_SOLO_TRIALS";
import { MotionUsage } from "./MotionUsage";

/** The actions a trial performs in order, without what rides on them. */
function performed(trial: MotionUsage.ITrial): IPlaygroundComposition.IAction[] {
  return trial.composition.performers.find(({ subject }): boolean => subject === trial.act?.subject)?.actions ?? [];
}

// A staged trial brings the entry its act needs, so the act plays without a scene.
for (const name of MOTION_SOLO_TRIALS.keys())
  test(`the staged trial of ${name} plays every action it states`, (): void => {
    const trial: MotionUsage.ITrial | null = MotionUsage.trial(name);
    assert.ok(trial?.alone && !trial.unstaged);
    const take: ReturnType<typeof TakeCompute.take> = TakeCompute.take(trial.composition, FILM_FPS);
    assert.ok("track" in take, "message" in take ? take.message : name);
    assert.deepEqual(
      take.timeline.tracks
        .find(({ subject }): boolean => subject === trial.act?.subject)!
        .spans.filter(({ overlay }): boolean => !overlay)
        .map((span): string => span.name),
      performed(trial).map((action): string => action.name),
    );
    assert.ok(take.track.frames > 1);
  });

test("every trial shows the motion it is named for, or the first playing scene that uses it", (): void => {
  for (const name of MotionInventory.templates.keys()) {
    const trial: MotionUsage.ITrial | null = MotionUsage.trial(name);
    if (trial === null) continue;
    if (trial.alone) {
      assert.equal(performed(trial)[trial.act!.index]?.name, name);
      assert.equal(trial.scene, null);
    } else {
      assert.equal(trial.act, null);
      assert.equal(trial.scene, MotionUsage.of(name).scenes[0]?.id, name);
    }
  }
});

test("the roles of a mutual act resolve to a scene that plays the act", (): void => {
  const used: Set<string> = new Set(
    SCENES.filter(({ hidden }): boolean => hidden !== true).flatMap(({ composition }): string[] =>
      (composition?.mutuals ?? []).map(({ name }): string => name),
    ),
  );
  assert.ok(used.size > 0);
  for (const name of used)
    for (const law of MotionInventory.mutual(name)?.laws ?? [])
      assert.notEqual(MotionUsage.trial(law), null, `${law} of ${name}`);
});
