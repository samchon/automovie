import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { release } from "./release";

describe("throwing release", async () => {
  const body = await humanFixtureBody("m-average");

  test("refuses on affordance/hand when the requested hand holds nothing and no launch prop is given", () => {
    const context = motionActionContext(body, { hand: "left" as const });
    assert.throws(
      () => release(context),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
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
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "hand" &&
        error.value === "right",
    );
  });
});
