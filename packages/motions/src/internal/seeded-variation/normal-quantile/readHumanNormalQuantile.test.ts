import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readHumanNormalQuantile } from "./readHumanNormalQuantile";

// Standard normal quantiles to 12 digits (Abramowitz and Stegun, Table 26.5;
// scipy.stats.norm.ppf). Acklam's rational approximation keeps a relative
// error below 1.15e-9 on (0, 1).
const TABLE: readonly (readonly [number, number])[] = [
  [0.5, 0],
  [0.8413447460685429, 1],
  [0.975, 1.959963984540054],
  [0.995, 2.5758293035489],
  [0.001, -3.090232306167813],
  [1e-6, -4.753424308822899],
  [0.02425, -1.9728657913669896],
];

describe("readHumanNormalQuantile", () => {
  test("reads the standard normal quantile within Acklam's relative error, central and tail", () => {
    for (const [p, z] of TABLE)
      assert.ok(Math.abs(readHumanNormalQuantile(p) - z) <= 1.2e-9 * Math.max(1, Math.abs(z)), `p = ${p}`);
  });

  test("is odd about one half: the quantile of 1 - p is minus that of p", () => {
    for (const p of [0.001, 0.01, 0.1, 0.3, 0.45])
      assert.ok(Math.abs(readHumanNormalQuantile(1 - p) + readHumanNormalQuantile(p)) < 1e-8);
  });

  test("increases with p, across both breakpoints", () => {
    let last: number = -Infinity;
    for (let p: number = 0.0005; p < 1; p += 0.0005) {
      const z: number = readHumanNormalQuantile(p);
      assert.ok(z > last);
      last = z;
    }
  });
});
