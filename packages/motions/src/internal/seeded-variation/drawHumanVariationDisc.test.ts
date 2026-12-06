import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { drawHumanVariationDisc } from "./drawHumanVariationDisc";

let context: (seed: string) => IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  context = (seed: string): IAutoMovieMotionHumanActionContext => motionActionContext(body, {}, { seed });
});

test("draws every point inside the disc", () => {
  for (const seed of ["a", "b", "c", "d", "e", "f", "g", "h"]) {
    const [x, y] = drawHumanVariationDisc(context(seed).series("disc"), 0.04);
    assert.ok(Math.hypot(x, y) <= 0.04 + 1e-15, `${seed}: ${x}, ${y}`);
  }
});

test("draws the same point for the same series and scales it with the radius", () => {
  const near = drawHumanVariationDisc(context("s").series("disc"), 0.01);
  assert.deepEqual(drawHumanVariationDisc(context("s").series("disc"), 0.01), near);
  const far = drawHumanVariationDisc(context("s").series("disc"), 0.03);
  assert.ok(Math.abs(far[0] - 3 * near[0]) < 1e-15);
  assert.ok(Math.abs(far[1] - 3 * near[1]) < 1e-15);
});

test("draws the centre for a zero radius", () => {
  const [x, y] = drawHumanVariationDisc(context("z").series("disc"), 0);
  assert.equal(Math.hypot(x, y), 0);
});
