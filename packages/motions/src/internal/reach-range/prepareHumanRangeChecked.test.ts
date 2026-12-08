
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanRangeChecked } from "./prepareHumanRangeChecked";

describe("prepareHumanRangeChecked", () => {
  const check = prepareHumanRangeChecked(90, "shoulder.flexion");

  test("accepts sourced degrees at zero, interior, and upper endpoint", () => {
    check({ type: "explicit", degrees: 0, source: "AAOS 1965" });
    check({ type: "explicit", degrees: 45, source: "AAOS 1965" });
    check({ type: "explicit", degrees: 90, source: "AAOS 1965" });
  });

  test("rejects blank or whitespace-only sources", () => {
    assert.throws(
      () => check({ type: "explicit", degrees: 30, source: "" }),
      /Explicit degrees state their source/,
    );
    assert.throws(
      () => check({ type: "explicit", degrees: 30, source: "   " }),
      /Explicit degrees state their source/,
    );
  });

  test("refuses negative degrees or degrees exceeding the bound", () => {
    assert.throws(
      () => check({ type: "explicit", degrees: -0.5, source: "AAOS 1965" }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "shoulder.flexion",
    );
    assert.throws(
      () => check({ type: "explicit", degrees: 90.5, source: "AAOS 1965" }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "shoulder.flexion",
    );
  });
});
