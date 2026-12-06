import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPrehensionCarryDuration } from "./readPrehensionCarryDuration";

/** McIntosh et al. 2018 two-factor reach time at zero width, seconds. */
function reach(distance: number): number {
  return -0.30607 + 0.29727 * Math.log10(1000 * Math.max(0.17, distance));
}

describe("readPrehensionCarryDuration", () => {
  test("keeps the reach time where its minimum-jerk peak stays under 1 m/s", () => {
    // 0.3 m: reach 0.4303 s, minimum-jerk peak 1.875 * 0.3 / 0.4303 = 1.307
    // m/s exceeds 1 m/s, so the carry is lengthened to 1.875 * 0.3 = 0.5625 s.
    assert.ok(Math.abs(readPrehensionCarryDuration(0.3) - 0.5625) < 1e-12);
    // 0.17 m: reach 0.3571 s keeps the peak at 0.893 m/s, under the cap.
    assert.ok(Math.abs(readPrehensionCarryDuration(0.17) - reach(0.17)) < 1e-12);
  });

  test("takes the shortest studied amplitude's time below 170 mm", () => {
    assert.ok(Math.abs(readPrehensionCarryDuration(0.05) - reach(0.17)) < 1e-12);
    assert.equal(readPrehensionCarryDuration(0), readPrehensionCarryDuration(0.1));
  });

  test("never lets the mean speed's minimum-jerk peak exceed 1 m/s", () => {
    for (const distance of [0.2, 0.4, 0.8, 1.6]) {
      const duration: number = readPrehensionCarryDuration(distance);
      assert.ok((1.875 * distance) / duration <= 1 + 1e-12);
    }
  });
});
