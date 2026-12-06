import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHumanNormalQuantileTail } from "./readHumanNormalQuantileTail";

describe("readHumanNormalQuantileTail", () => {
  test("gives the lower-tail quantile from q = sqrt(-2 ln p)", () => {
    // scipy.stats.norm.ppf: 0.001 -> -3.090232306167813, 0.01 -> -2.3263478740408408.
    for (const [p, z] of [
      [0.001, -3.090232306167813],
      [0.01, -2.3263478740408408],
    ] as const)
      assert.ok(Math.abs(readHumanNormalQuantileTail(Math.sqrt(-2 * Math.log(p))) - z) < 4e-9);
  });
});
