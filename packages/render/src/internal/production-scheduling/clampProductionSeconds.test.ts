import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clampProductionSeconds } from "./clampProductionSeconds";

describe("clampProductionSeconds", (): void => {
  test("keeps times inside the closed interval and clamps those outside", (): void => {
    const cases: readonly [number, number][] = [
      [-0.5, 0],
      [0, 0],
      [1.25, 1.25],
      [4, 4],
      [4.5, 4],
      [-Infinity, 0],
      [Infinity, 4],
    ];
    for (const [seconds, expected] of cases)
      assert.equal(clampProductionSeconds(seconds, 4), expected, String(seconds));
  });

  test("refuses a nonpositive duration", (): void => {
    for (const duration of [0, -1])
      assert.throws(() => clampProductionSeconds(0, duration), /Production duration must be positive/);
  });
});
