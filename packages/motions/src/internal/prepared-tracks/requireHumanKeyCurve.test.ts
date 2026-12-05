import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHumanKeyCurve } from "./requireHumanKeyCurve";

test("retains an admitted curve and carries only the diagnostics a caller can repair", () => {
  const curve = Object.freeze({ read: (seconds: number): number => seconds });
  assert.equal(requireHumanKeyCurve({ success: true, value: curve }), curve);

  assert.throws(
    () =>
      requireHumanKeyCurve({
        success: false,
        type: "velocity",
        axis: "keys[1].velocity",
        value: -3,
        feasible: { type: "range", minimum: 0, maximum: 4, unit: "m/s" },
        fix: "set the outgoing rate to zero",
      }),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "keys[1].velocity");
      assert.equal(error.value, -3);
      assert.deepEqual(error.feasible, {
        kind: "range",
        minimum: 0,
        maximum: 4,
        unit: "m/s",
      });
      assert.equal(
        error.reason,
        "the declared tangent turns the curve back between keys",
      );
      assert.equal(error.fix, "set the outgoing rate to zero");
      return true;
    },
  );
});
