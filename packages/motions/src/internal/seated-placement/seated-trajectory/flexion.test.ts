import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { flexion } from "./flexion";

describe("flexion", () => {
  // Janssen, Bussmann and Stam (2002): 35 + 50 (1 - r) degrees.
  for (const [ratio, degrees] of [
    [1, 35],
    [0.5, 60],
    [0, 85],
    [1.2, 25],
  ] as const)
    test(`reaches ${degrees} degrees at seat ratio ${ratio}`, () => {
      assert.ok(Math.abs(flexion(ratio) - degrees) < 1e-12);
    });

  test("flexes more for a lower seat", () => {
    assert.ok(flexion(0.6) > flexion(0.8));
  });
});
