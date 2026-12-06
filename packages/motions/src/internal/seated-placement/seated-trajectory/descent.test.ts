import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { descent } from "./descent";

describe("descent", () => {
  // Janssen, Bussmann and Stam (2002): 2 (1 + 0.6 (1 - r)) seconds.
  for (const [ratio, seconds] of [
    [1, 2],
    [0.5, 2.6],
    [0, 3.2],
  ] as const)
    test(`takes ${seconds} s at seat ratio ${ratio}`, () => {
      assert.ok(Math.abs(descent(ratio) - seconds) < 1e-12);
    });

  test("stays within the 1.5 to 2.5 s healthy range for seats near knee height", () => {
    for (const ratio of [0.8, 0.9, 1, 1.1]) {
      const seconds: number = descent(ratio);
      assert.ok(seconds >= 1.5 && seconds <= 2.5, `${ratio}: ${seconds}`);
    }
  });
});
