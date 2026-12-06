import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhase } from "./prepareAuthoredHumanPhase";

let context: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  context = motionActionContext(await humanFixtureBody("m-average"), {});
});

test("lays the delay, approach, hold and release out as a phrase, the release mirroring the approach", () => {
  const phases = prepareAuthoredHumanPhase(context, { approach: 1, hold: 0.5, delay: 0.25 });
  // Wait 0.25 s, approach 1 s, hold 0.5 s, release as long as the approach.
  assert.deepEqual(
    (["start", "approach", "contact", "release", "end"] as const).map(phases.time),
    [0, 0.25, 1.25, 1.75, 2.75],
  );
  assert.deepEqual(
    phases.events().map(({ name, time }): [string, number] => [name, time]),
    [
      ["ready", 0.25],
      ["strokeStart", 0.25],
      ["approach", 0.25],
      ["stroke", 1.25],
      ["contact", 1.25],
      ["strokeEnd", 1.75],
      ["relax", 1.75],
      ["release", 1.75],
    ],
  );
});

test("takes the release's own length when one is given", () => {
  const phases = prepareAuthoredHumanPhase(context, { approach: 1, release: 0.5 });
  assert.equal(phases.time("contact"), 1);
  assert.equal(phases.end, 1.5);
});

test("refuses a negative delay and a phrase of no length", () => {
  assert.throws(
    (): unknown => prepareAuthoredHumanPhase(context, { approach: 1, delay: -0.25 }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === "spec.wait",
  );
  assert.throws(
    (): unknown => prepareAuthoredHumanPhase(context, { approach: 0 }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.kind === "parameter" && error.axis === "spec",
  );
});
