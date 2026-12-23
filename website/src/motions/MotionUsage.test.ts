import { FILM_FPS } from "@automovie/gallery";
import { TakeCompute } from "@automovie/gallery/compute";
import assert from "node:assert/strict";
import { test } from "vitest";

import { MotionUsage } from "./MotionUsage";

// These actions need the preceding action's final base even in the solo player.
for (const [name, entry, opener] of [
  ["land", "aerialJump", "stand"],
  ["treadWater", "swim", null],
  ["floating", "swim", null],
  ["pnfHamstring", "lieDown", "stand"],
  ["seatedHold", "sitOnFloor", "stand"],
  ["rise", "seatedTransitionsSit", "stand"],
  ["shift", "seatedTransitionsSit", "stand"],
] as const)
  test(`the ${name} trial plays through its ${entry} entry`, (): void => {
    const trial: MotionUsage.ITrial | null = MotionUsage.trial(name);
    assert.ok(trial?.alone);
    const take: ReturnType<typeof TakeCompute.take> = TakeCompute.take(trial.composition, FILM_FPS);
    assert.ok("track" in take, "message" in take ? take.message : name);
    const spans = take.timeline.tracks.find((track) => track.subject === "a")!.spans;
    assert.deepEqual(
      spans.map((span) => span.name),
      opener === null ? [entry, name] : [opener, entry, name],
    );
    assert.ok(take.track.frames > 1);
  });

test("mutual role laws resolve to their playing scene trial", (): void => {
  const trial: MotionUsage.ITrial | null = MotionUsage.trial("assistedTransferBody");
  assert.equal(trial?.alone, false);
  assert.equal(trial?.scene, "supported-chair-to-bed");
});
