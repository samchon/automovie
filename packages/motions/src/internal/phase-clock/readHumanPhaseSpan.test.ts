import assert from "node:assert/strict";
import { test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { readHumanPhaseSpan } from "./readHumanPhaseSpan";

test("reads the seconds from one instant to another, negative when read backwards", async () => {
  // Contact at 0.5 s, release a 0.25 s hold later, the end 1 s after that.
  const phases = AutoMovieMotionHumanPhases.of(
    motionActionContext(await humanFixtureBody("m-average"), {}),
    { approach: 0.5, hold: 0.25, release: 1 },
  );
  assert.equal(readHumanPhaseSpan(phases, "contact", "release"), 0.25);
  assert.equal(readHumanPhaseSpan(phases, "release", "contact"), -0.25);
  assert.equal(readHumanPhaseSpan(phases, "contact", "contact"), 0);
});
