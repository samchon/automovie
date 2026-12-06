import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { walkTempoStepProgress } from "./walkTempoStepProgress";

describe("walkTempoStepProgress", () => {
  test("integrates the rate 1 + A sin²(pi u) from the step's start", () => {
    // The integral of sin²(pi u) is u / 2 - sin(2 pi u) / (4 pi): 0 at 0, 1/4 at 1/2, 1/2 at 1.
    const amplitude: number = -0.4;
    assert.equal(walkTempoStepProgress(amplitude, 0), 0);
    assert.ok(Math.abs(walkTempoStepProgress(amplitude, 0.5) - (0.5 + amplitude / 4)) <= 1e-15);
    assert.ok(Math.abs(walkTempoStepProgress(amplitude, 1) - (1 + amplitude / 2)) <= 1e-15);
  });

  test("keeps the film share for an unwarped step", () => {
    for (const u of [0, 0.125, 0.5, 0.9]) assert.equal(walkTempoStepProgress(0, u), u);
  });

  test("advances symmetrically about the step's middle", () => {
    const amplitude: number = 0.6;
    const half: number = walkTempoStepProgress(amplitude, 0.5);
    for (const d of [0.1, 0.3])
      assert.ok(
        Math.abs(
          walkTempoStepProgress(amplitude, 0.5 + d) - half -
            (half - walkTempoStepProgress(amplitude, 0.5 - d)),
        ) <= 1e-15,
      );
  });
});
