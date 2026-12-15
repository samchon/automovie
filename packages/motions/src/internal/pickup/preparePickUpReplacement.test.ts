import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPreparedHumanPlan } from "../action-preparation/readPreparedHumanPlan";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { syntheticHumanPlan } from "../test/motions/synthetic/syntheticHumanPlan";
import { preparePickUpReplacement } from "./preparePickUpReplacement";

test("a missing preview contact cannot hide the original pickup pace refusal", () => {
  const error: IAutoMovieMotionError = toHumanMotionError({
    kind: "reach",
    axis: "duration",
    value: 0.5,
    feasible: { kind: "range", minimum: 1, maximum: null, unit: "s" },
    reason: "the arm needs more time",
    fix: "lengthen the reach",
  });
  const preview: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({ duration: 0.5 });
  const result: ReturnType<typeof preparePickUpReplacement> = preparePickUpReplacement({
    success: true,
    value: {
      ...preview,
      prepare: () => ({ success: false, value: preview, errors: [error] }),
    },
  });
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0], error);
});

test("a replacement keeps the prepared closure and digit check without solving again", () => {
  let calls: number = 0;
  const verifyDisplayed: NonNullable<IAutoMovieMotionHumanActionPlan["verifyDisplayed"]> =
    () => undefined;
  const preview: IAutoMovieMotionHumanActionPlan = syntheticHumanPlan({ duration: 1 });
  const plan: IAutoMovieMotionHumanActionPlan = {
    ...preview,
    verifyDisplayed,
    prepare() {
      ++calls;
      return {
        success: true,
        value: {
          ...preview,
          prepare: this.prepare,
          contact: "gripClosed",
          events: [{ name: "gripClosed", time: 0.5 }],
        },
      };
    },
  };
  const result: ReturnType<typeof preparePickUpReplacement> =
    preparePickUpReplacement({ success: true, value: plan });
  assert.ok(result.success && result.value !== undefined);
  const settled: ReturnType<typeof readPreparedHumanPlan> = readPreparedHumanPlan(result.value);
  assert.ok(settled.success);
  assert.equal(calls, 1);
  assert.equal(settled.value.contact, "gripClosed");
  assert.equal(settled.value.verifyDisplayed, verifyDisplayed);
  assert.equal(preparePickUpReplacement({ success: true, value: preview }).value, undefined);
});
