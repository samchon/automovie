import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { release } from "./release";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

describe("throwing release", async () => {
  const body = await humanFixtureBody("m-average");

  test("refuses on affordance/hand when the requested hand holds nothing and no launch prop is given", () => {
    const context = motionActionContext(body, { hand: "left" as const });
    assert.throws(
      () => release(context),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.kind === "affordance" &&
        error.axis === "hand" &&
        error.value === "left",
    );
  });

  test("defaults to right hand and refuses when right hand holds nothing", () => {
    const context = motionActionContext(body, {});
    assert.throws(
      () => release(context),
      (error: unknown): boolean =>
        isHumanMotionAbort(error) &&
        error.kind === "affordance" &&
        error.axis === "hand" &&
        error.value === "right",
    );
  });
});
