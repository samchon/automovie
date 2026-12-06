import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { requireNonnegativeHumanVariationValue } from "./requireNonnegativeHumanVariationValue";

describe("requireNonnegativeHumanVariationValue", () => {
  test("admits zero and refuses the next value below it, reporting [0, ∞) in its unit", () => {
    requireNonnegativeHumanVariationValue("radius", 0, "m");
    assert.throws(
      () => requireNonnegativeHumanVariationValue("radius", -Number.MIN_VALUE, "m"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "radius" &&
        JSON.stringify(error.feasible) === JSON.stringify({ kind: "range", minimum: 0, maximum: null, unit: "m" }) &&
        error.fix === "give the radius as 0 or more metres",
    );
  });

  test("words a unitless value without a unit", () => {
    assert.throws(
      () => requireNonnegativeHumanVariationValue("share", -0.5, ""),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.reason === "a share of -0.5" && error.fix === "give the share as 0 or more",
    );
  });
});
