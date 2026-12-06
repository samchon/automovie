import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prefixed } from "./prefixed";

describe("prefixed", () => {
  test("returns the step's result", () => {
    assert.equal(prefixed("left.", (): number => 7), 7);
  });

  test("prefixes a refusal's axis and keeps the rest of it", () => {
    try {
      prefixed("arms.left.", (): never => {
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "goal",
          value: 1.2,
          feasible: { kind: "range", minimum: 0, maximum: 0.7, unit: "m" },
          reason: "too far",
          fix: "come closer",
        });
      });
      assert.fail("not refused");
    } catch (error) {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.axis, "arms.left.goal");
      assert.equal(error.kind, "reach");
      assert.equal(error.value, 1.2);
      assert.deepEqual(error.feasible, { kind: "range", minimum: 0, maximum: 0.7, unit: "m" });
      assert.equal(error.reason, "too far");
      assert.equal(error.fix, "come closer");
    }
  });

  test("passes any other error through unchanged", () => {
    const thrown: Error = new RangeError("other");
    assert.throws(
      () =>
        prefixed("left.", (): never => {
          throw thrown;
        }),
      (error: unknown): boolean => error === thrown,
    );
  });
});
