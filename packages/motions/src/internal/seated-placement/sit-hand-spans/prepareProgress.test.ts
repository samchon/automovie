import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareProgress } from "./prepareProgress";

describe("prepareProgress", () => {
  test("follows the minimum-jerk share from start to ready", () => {
    const progress = prepareProgress({ start: 1, ready: 3 });
    // Flash and Hogan (1985): s(u) = 10u^3 - 15u^4 + 6u^5.
    const share = (u: number): number => u * u * u * (10 - 15 * u + 6 * u * u);
    assert.equal(progress(0.5), 0);
    assert.equal(progress(1), 0);
    assert.ok(Math.abs(progress(1.5) - share(0.25)) < 1e-12);
    assert.ok(Math.abs(progress(2) - 0.5) < 1e-12);
    assert.equal(progress(3), 1);
    assert.equal(progress(4), 1);
  });

  test("rests a hand already in place from its ready second", () => {
    const progress = prepareProgress({ start: 0.75, ready: 0.75 });
    assert.equal(progress(0.7), 0);
    assert.equal(progress(0.75), 1);
    assert.equal(progress(2), 1);
  });
});
