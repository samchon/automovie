import type { IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanRepeat } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanStrokeSide } from "./humanStrokeSide";

describe("humanStrokeSide", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {}, { holds: { right: "brush" } });
  const goal: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: { x: 0, y: 1, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const slide: IAutoMovieMotionHumanRepeat.IStroke = { type: "slide", goal, along: "line", travel: 0.1 };

  test("strokes a between stroke on the side of the point it starts from", () => {
    // The side reads only the between stroke's starting effector.
    const between = { type: "between", from: { effector: { type: "held", prop: "brush" } } } as unknown as IAutoMovieMotionHumanRepeat.IStroke;
    assert.equal(humanStrokeSide(context, between, { type: "hand", side: "left" }), "right");
  });

  test("strokes on the side of the stroke's own effector, else the command's", () => {
    const twist: IAutoMovieMotionHumanRepeat.IStroke = { type: "twist", effector: { type: "hand", side: "left" }, angle: 30 };
    assert.equal(humanStrokeSide(context, twist, { type: "hand", side: "right" }), "left");
    assert.equal(humanStrokeSide(context, slide, { type: "held", prop: "brush" }), "right");
  });

  test("refuses a stroke that names no effector anywhere", () => {
    assert.throws(
      () => humanStrokeSide(context, slide, undefined),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "effector",
    );
  });
});
