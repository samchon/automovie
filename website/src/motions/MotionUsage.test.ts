import { FILM_FPS } from "@automovie/gallery";
import { TakeCompute } from "@automovie/gallery/compute";
import assert from "node:assert/strict";
import { test } from "vitest";

import { MotionUsage } from "./MotionUsage";

// These actions need the preceding action's final base even in the solo player.
for (const [name, entry] of [
  ["land", "aerialJump"],
  ["floating", "swim"],
  ["treadWater", "swim"],
  ["pnfHamstring", "lieDown"],
  ["seatedHold", "sitOnFloor"],
  ["rise", "seatedTransitionsSit"],
  ["shift", "seatedTransitionsSit"],
] as const)
  test(`the ${name} trial plays through its ${entry} entry`, (): void => {
    const trial: MotionUsage.ITrial | null = MotionUsage.trial(name);
    assert.ok(trial?.alone);
    const take: ReturnType<typeof TakeCompute.take> = TakeCompute.take(trial.composition, FILM_FPS);
    assert.ok("track" in take, "message" in take ? take.message : name);
    const spans = take.timeline.tracks.find((track) => track.subject === "a")!.spans;
    assert.deepEqual(spans.map((span) => span.name), ["stand", entry, name]);
    assert.ok(take.track.frames > 1);
  });
