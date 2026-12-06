import type { IAutoMovieSimplexAtom } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mixRecoveryFeasibleSqpStep } from "./mixRecoveryFeasibleSqpStep";

describe("mixRecoveryFeasibleSqpStep", (): void => {
  test("keeps the nominal step when it is admissible", (): void => {
    const objective: IAutoMovieSimplexAtom = { indices: [0], values: [-1], offset: 0 };
    const easy = mixRecoveryFeasibleSqpStep([objective, { indices: [0], values: [1], offset: 2 }], [1], [1], 0.5);
    assert.deepEqual(easy.step, [1], "the nominal step");
    assert.equal(easy.weight, 0.5, "the nominal weight");
    assert.equal(easy.numericalAttempted, false, "no numerical attempt");
  });

  test("selects the least admissible blend after an unsafe nominal step", (): void => {
    // The quarter blend of (2, 0) and (0, 1) violates x ≤ 1; the row is met at weight 1/2.
    const hard = mixRecoveryFeasibleSqpStep(
      [
        { indices: [0, 1], values: [-1, -1], offset: 0 },
        { indices: [0], values: [1], offset: 1 },
      ],
      [2, 0],
      [0, 1],
      0.25,
    );
    assert.equal(hard.numericalAttempted, true, "a numerical attempt");
    assert.equal(hard.numericalSupported, true, "a supported step");
    assert.ok(hard.weight > 0.5 && Math.abs(hard.weight - 0.5) <= 1e-9, "the weight just above one half");
    assert.ok(hard.step !== null && hard.step[0]! <= 1 && Math.abs(hard.step[0]! - 1) <= 1e-9, "the step meets the row");
  });
});
