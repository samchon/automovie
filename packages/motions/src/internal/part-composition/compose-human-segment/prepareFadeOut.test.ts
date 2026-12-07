import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { prepareFadeOut } from "./prepareFadeOut";

describe("prepareFadeOut", () => {
  const fadeOut = prepareFadeOut();
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();

  test("shares the minimum-jerk weight of the time remaining", () => {
    assert.equal(fadeOut(0.125, 0.5), share(0.25));
    assert.equal(fadeOut(0.375, 0.5), share(0.75));
  });

  test("holds full weight before the fade and none past it", () => {
    assert.equal(fadeOut(1, 0.4), 1);
    assert.equal(fadeOut(0, 0.4), 0);
    assert.equal(fadeOut(-0.2, 0.4), 0);
  });
});
