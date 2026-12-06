import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanRepeat } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanRepeatLength } from "./readHumanRepeatLength";

describe("readHumanRepeatLength", () => {
  // These branches decide before reading the context or the stroke's geometry.
  const context = {} as IAutoMovieMotionHumanActionContext;
  const length = (fields: object): IAutoMovieMotionHumanRepeat.ILength =>
    ({ stroke: { type: "trace" }, ...fields }) as unknown as IAutoMovieMotionHumanRepeat.ILength;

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
