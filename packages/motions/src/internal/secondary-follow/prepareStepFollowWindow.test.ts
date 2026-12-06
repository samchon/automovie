import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IFollowWindow } from "./IFollowWindow";
import { prepareStepFollowWindow } from "./prepareStepFollowWindow";

/** Follow `b`'s steps placed as `walk`, 0.2 s behind, over 1 s. */
const WINDOW: IFollowWindow = {
  partner: "b",
  anchor: "walk",
  start: 0,
  delay: 0.2,
  holdEnd: 1,
  actionEnd: 1,
};

let context: IAutoMovieMotionHumanActionContext;
before(async (): Promise<void> => {
  // Subject `a`, with no placed actions.
  context = motionActionContext(await humanFixtureBody("m-average"), {});
});

/** Whether a call refuses the participant at `axis` naming `value`, for `reason` when given. */
function refuses(
  axis: string,
  value: unknown,
  reason?: string,
): (error: unknown) => boolean {
  return (error: unknown): boolean => {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    assert.equal(error.kind, "participant");
    assert.equal(error.axis, axis);
    assert.equal(error.value, value);
    if (reason !== undefined) assert.equal(error.reason, reason);
    return true;
  };
}

test("refuses following oneself before reading any schedule", () => {
  assert.throws(
    () => prepareStepFollowWindow(context, { ...WINDOW, partner: "a" }),
    refuses("partner", "a"),
  );
});

test("refuses a partner named without the placed action that holds its steps", () => {
  assert.throws(
    () => prepareStepFollowWindow(context, { ...WINDOW, anchor: undefined }),
    refuses("anchor", null, "the subject b alone supplies no placed support schedule"),
  );
});

test("turns an anchor the performance never placed into a refusal on anchor", () => {
  assert.throws(
    () => prepareStepFollowWindow(context, WINDOW),
    refuses("anchor", "walk", "A unit context reads no placed action walk"),
  );
});
