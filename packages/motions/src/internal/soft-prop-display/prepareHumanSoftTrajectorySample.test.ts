import type { IAutoMovieMotionHumanPerformanceSoft } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanSoftTrajectorySample } from "./prepareHumanSoftTrajectorySample";

describe("prepareHumanSoftTrajectorySample", () => {
  test("selects the recorded step and fraction for clamped and out-of-order film seconds", () => {
    const steps: Float64Array[] = [
      new Float64Array([10, 0, 0]),
      new Float64Array([20, 0, 0]),
      new Float64Array([40, 0, 0]),
    ];
    const solved: IAutoMovieMotionHumanPerformanceSoft.ISolved = {
      dt: 0.5,
      steps,
      hands: [],
      loads: [],
    };
    const at = prepareHumanSoftTrajectorySample(solved, (first, next, share) => ({
      first,
      next,
      share,
    }));

    for (const [time, first, next, share] of [
      [0.75, 1, 2, 0.5],
      [1.75, 2, 2, 0],
      [0.5, 1, 2, 0],
      [-0.5, 0, 1, 0],
      [0.125, 0, 1, 0.25],
      [0.75, 1, 2, 0.5],
    ] as const) {
      const sample = at(time);
      assert.equal(sample.first, steps[first]);
      assert.equal(sample.next, steps[next]);
      assert.equal(sample.share, share);
    }
  });
});
