import type { IAutoMovieMotionHumanRepeat } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanRepeatLength } from "./readHumanRepeatLength";

describe("readHumanRepeatLength", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const stroke: IAutoMovieMotionHumanRepeat.IStroke = {
    type: "twist",
    effector: { type: "hand", side: "right" },
    angle: 30,
  };
  const length = (
    fields: Omit<IAutoMovieMotionHumanRepeat.ILength, "stroke">,
  ): IAutoMovieMotionHumanRepeat.ILength => ({ stroke, ...fields });

  test("lasts the count of given cycles", () => {
    assert.equal(readHumanRepeatLength(context, length({ count: 3, cycleSeconds: 0.5 })), 1.5);
  });

  test("refuses a count that is not a positive whole number before anything else", () => {
    assert.throws(
      () => readHumanRepeatLength(context, length({ count: 0, cycleSeconds: 0.5 })),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "count",
    );
  });

  test("refuses a pace of no speed or a backward one", () => {
    for (const speed of [0, -0.2])
      assert.throws(
        () => readHumanRepeatLength(context, length({ count: 2, speed })),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "speed" &&
          error.value === speed &&
          error.reason === "a stroke paced at no speed never ends",
      );
  });
});
