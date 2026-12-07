import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanSkill,
  IAutoMovieRandom,
} from "@automovie/interface";

import { resolve } from "./resolve";
import { series } from "./series";
import { stream } from "./stream";

describe("series", () => {
  const trained: IAutoMovieMotionHumanSkill = resolve(
    { type: "level", level: "trained" },
    "take-seed",
  );

  test("replays identical indexed blocks for equal inputs and separates every domain axis", () => {
    const first: IAutoMovieRandom = series(trained, "actorA", "walk", "timing");
    const replay: IAutoMovieRandom = series(trained, "actorA", "walk", "timing");
    assert.deepEqual(replay.block(8), first.block(8));

    const seeds: string[] = [
      first.seed,
      series({ ...trained, seed: "other-seed" }, "actorA", "walk", "timing").seed,
      series(trained, "actorB", "walk", "timing").seed,
      series(trained, "actorA", "turn", "timing").seed,
      series(trained, "actorA", "walk", "path").seed,
      stream(trained, "actorA", "walk", 0, "timing").seed,
    ];
    assert.equal(new Set(seeds).size, seeds.length);
  });
});
