import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requirePositiveHumanVariationValue } from "./requirePositiveHumanVariationValue";

describe("requirePositiveHumanVariationValue", () => {
  test("admits the least positive duration and refuses zero with the open range (0, ∞) s", () => {
    requirePositiveHumanVariationValue("duration", Number.MIN_VALUE);
    assert.throws(
      () => requirePositiveHumanVariationValue("duration", 0),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.axis === "duration" &&
        error.feasible !== null &&
        error.feasible.kind === "range" &&
        error.feasible.minimum === 0 &&
        error.feasible.open === "minimum",
    );
  });
});
