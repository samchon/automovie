import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanRepeatCount } from "./admitHumanRepeatCount";

test("admitHumanRepeatCount admits a positive whole count", () => {
  for (const count of [1, 2, 40]) assert.doesNotThrow(() => admitHumanRepeatCount(count));
});

test("admitHumanRepeatCount refuses zero, a negative or a fractional count on its axis", () => {
  for (const count of [0, -1, 1.5])
    assert.throws(
      () => admitHumanRepeatCount(count),
      (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "count" && error.value === count,
    );
});
