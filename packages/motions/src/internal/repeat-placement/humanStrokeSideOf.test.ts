import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanStrokeSideOf } from "./humanStrokeSideOf";

describe("humanStrokeSideOf", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {}, { holds: { right: "brush" } });

  test("reads a hand's or foot's own side", () => {
    assert.equal(humanStrokeSideOf(context, { type: "hand", side: "left" }), "left");
    assert.equal(humanStrokeSideOf(context, { type: "foot", side: "right" }), "right");
  });

  test("reads a held prop's side from the hand that holds it", () => {
    assert.equal(humanStrokeSideOf(context, { type: "held", prop: "brush" }), "right");
  });

  test("refuses a prop no hand holds as an affordance", () => {
    assert.throws(
      () => humanStrokeSideOf(context, { type: "held", prop: "cup" }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "effector.prop" &&
        error.value === "cup",
    );
  });

  test("refuses an effector that does not stroke as a parameter", () => {
    assert.throws(
      () => humanStrokeSideOf(context, { type: "knee", side: "left" }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "effector" &&
        error.value === "knee" &&
        error.reason === "a stroke moves a hand, a held prop or a foot, not a knee",
    );
  });
});
