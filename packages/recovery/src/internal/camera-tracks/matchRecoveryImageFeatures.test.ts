import type { IAutoMovieRecoveryImageFeaturesExtraction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { matchRecoveryImageFeatures } from "./matchRecoveryImageFeatures";

describe("reciprocal image descriptor matching", (): void => {
  test("keeps unique reciprocal choices in first-image order and refuses the exact workload cap overrun", (): void => {
    const left = [feature([1], 5), feature([0, 1], 7), feature([0, 0, 1], 9)];
    const right = [feature([0, 1], 10), feature([1], 12), feature([0, 0, 0, 1], 14)];
    assert.deepEqual(matchRecoveryImageFeatures(left, right, 0.75, 9), [
      { firstIndex: 0, secondIndex: 1, first: [5, 0], second: [12, 0], squaredDescriptorDistance: 0, descriptorDistanceRatio: 0 },
      { firstIndex: 1, secondIndex: 0, first: [7, 0], second: [10, 0], squaredDescriptorDistance: 0, descriptorDistanceRatio: 0 },
    ]);
    assert.throws(() => matchRecoveryImageFeatures(left, right, 0.75, 8), /descriptor pair budget exhausted/u);
    assert.deepEqual(matchRecoveryImageFeatures(left, right.slice(0, 1), 0.75, 0), []);
  });

  test("treats exactly half the alternative distance as equality at the strict ratio gate", (): void => {
    const left = [feature([1], 1)];
    const right = [feature([0.75, 0.5, 0.25, 0.25, 0.25], 2), feature([0, 1], 3)];
    // Both descriptors are unit length, with query inner products 3/4 and 0.
    assert.deepEqual(matchRecoveryImageFeatures(left, right, 0.5, 2), []);
    assert.deepEqual(matchRecoveryImageFeatures(left, right, 0.51, 2), [{
      firstIndex: 0, secondIndex: 0, first: [1, 0], second: [2, 0],
      squaredDescriptorDistance: 0.5, descriptorDistanceRatio: 0.5,
    }]);
  });
});

function feature(coefficients: readonly number[], x: number): IAutoMovieRecoveryImageFeaturesExtraction.IResultPoint {
  const descriptor: Float64Array = new Float64Array(128);
  descriptor.set(coefficients);
  return { point: [x, 0], scale: 1, orientationRadians: 0, response: 1, descriptor };
}
