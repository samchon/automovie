import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFadeOut } from "./prepareFadeOut";

test("prepareFadeOut", async (t) => {
  const fadeOut = prepareFadeOut();
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();

  await t.test("shares the minimum-jerk weight of the time remaining", () => {
    assert.equal(fadeOut(0.125, 0.5), share(0.25));
    assert.equal(fadeOut(0.375, 0.5), share(0.75));
  });

  await t.test("holds full weight before the fade and none past it", () => {
    assert.equal(fadeOut(1, 0.4), 1);
    assert.equal(fadeOut(0, 0.4), 0);
    assert.equal(fadeOut(-0.2, 0.4), 0);
  });
});
