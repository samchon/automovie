import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesScaled,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readScaledPhaseLength } from "./readScaledPhaseLength";

/** A body 1.75 m tall, its hips 3 m up, its leg 0.375 + 0.5 = 0.875 m long. */
let context: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  const base: IAutoMovieMotionHumanActionContext = motionActionContext(await humanFixtureBody("m-average"), {});
  context = {
    ...base,
    body: {
      ...base.body,
      measure: { ...base.body.measure, hipHeight: 3, thigh: 0.375, shank: 0.5, stature: 1.75 },
    },
  };
});

function scaled(
  by: IAutoMovieMotionHumanPhasesScaled["by"],
  duration: number,
  reference: number,
): IAutoMovieMotionHumanPhasesScaled {
  return { type: "scaled", by, duration, reference };
}

/** Whether a call refuses the given axis. */
function refuses(axis: string, value: number): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === axis &&
    error.value === value;
}

test("scales the duration by the square root of the body's measure over the reference", () => {
  // Hips 3 m against 0.75 m: four times the length, twice the time.
  assert.equal(readScaledPhaseLength(context, "a", scaled("hipHeight", 0.75, 0.75)), 1.5);
  // The leg, thigh plus shank, 0.875 m against 0.21875 m: again twice.
  assert.equal(readScaledPhaseLength(context, "a", scaled("legLength", 0.5, 0.21875)), 1);
  // Stature 1.75 m against 7 m: a quarter of the length, half the time.
  assert.equal(readScaledPhaseLength(context, "a", scaled("stature", 2, 7)), 1);
  // A body the reference's size keeps the duration.
  assert.equal(readScaledPhaseLength(context, "a", scaled("stature", 0.6, 1.75)), 0.6);
});

test("keeps an instant an instant at any positive reference", () => {
  assert.equal(
    readScaledPhaseLength(context, "a", scaled("hipHeight", 0, Number.MIN_VALUE)),
    0,
  );
});

test("refuses a reference of no positive length, before the duration", () => {
  assert.throws(
    (): unknown => readScaledPhaseLength(context, "spec.a", scaled("hipHeight", 1, 0)),
    (error: unknown): boolean =>
      refuses("spec.a.reference", 0)(error) &&
      (error as AutoMovieMotionHumanRefusal).feasible?.kind === "range",
  );
  assert.throws(
    (): unknown => readScaledPhaseLength(context, "spec.a", scaled("hipHeight", -1, -0.5)),
    refuses("spec.a.reference", -0.5),
  );
});

test("refuses a negative duration on its own axis, unscaled", () => {
  assert.throws(
    (): unknown => readScaledPhaseLength(context, "spec.a", scaled("hipHeight", -0.25, 0.75)),
    refuses("spec.a.duration", -0.25),
  );
});
