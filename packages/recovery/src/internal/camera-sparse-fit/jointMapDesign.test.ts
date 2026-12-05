import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryMapJointBlock,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { factorRecoveryMapDesign } from "./factorRecoveryMapDesign";
import { factorRecoveryMapMetric } from "./factorRecoveryMapMetric";
import { prepareRecoveryMapJointBlocks } from "./prepareRecoveryMapJointBlocks";
import { solveRecoveryMapDesign } from "./solveRecoveryMapDesign";
import { solveRecoveryMapJointStep } from "./solveRecoveryMapJointStep";

describe("camera and landmark designs", (): void => {
  test("qualifies the original design separately from damping and restores its column scales", (): void => {
    const rows: number[][] = [[2, 0], [0, 4], [0, 0], [0, 0]];
    const observations: number[] = [6, 16, 0, 0];
    const factor = factorRecoveryMapDesign(rows, observations, 1e-8, budget);
    assert.deepEqual(factor.scales, [2, 4]);
    assert.ok(Math.abs(factor.designRatio - 1) <= 1e-14);
    assertStep(solveRecoveryMapDesign(rows, observations, 1e-8, 0, budget).step, [3, 4]);
    // Unit damping on orthonormal rows halves both physical coordinates.
    assertStep(solveRecoveryMapDesign(rows, observations, 1e-8, 1, budget).step, [1.5, 2]);
    assert.throws(
      () => solveRecoveryMapDesign([[1, 1], [1, 1]], [0, 0], 1e-8, 1, budget),
      /rank-degenerate local design/u,
    );
  });

  test("recovers independent physical camera and point increments from a joint block", (): void => {
    const prepared = prepareRecoveryMapJointBlocks(blocks, 1e-8, budget, true);
    assert.deepEqual(prepared.cameraScales, [5]);
    assert.deepEqual(prepared.pointScales, [[2, 3, 4]]);
    const joint = solveRecoveryMapJointStep(blocks, 1e-8, 0, budget);
    assertStep(joint.cameraStep, [5]);
    assertStep(joint.pointSteps[0]!, [2, 3, 4]);
    assert.equal(joint.metric, undefined);
    const damped = solveRecoveryMapJointStep(blocks, 1e-8, 1, budget, true);
    assertStep(damped.cameraStep, [2.5]);
    assertStep(damped.pointSteps[0]!, [1, 1.5, 2]);
    assert.equal(damped.metric?.width, 4);
    assert.throws(
      () => prepareRecoveryMapJointBlocks(blocks, 1e-8, { ...budget, maxLinearEntries: 12 }, true),
      /bounded joint blocks/u,
    );
  });

  test("preserves the original block scales in the physical inverse metric", (): void => {
    const result = factorRecoveryMapMetric(blocks, 1e-8, 0, budget);
    assert.deepEqual(result.cameraScales, [5]);
    assert.deepEqual(result.pointScales, [[2, 3, 4]]);
    const covector = result.metric.whiten({ indices: [0, 1, 2, 3], values: [5, 2, 3, 4], offset: 7 });
    assert.deepEqual(covector.indices, [0, 1, 2, 3]);
    assert.equal(covector.offset, 7);
    // QR pivot sign is immaterial to the length of the whitened covector.
    assert.ok(Math.abs(Math.hypot(...covector.values) - 2) <= 1e-14);
  });
});

const budget: IAutoMovieRecoveryCameraMapBudget = {
  maxPixels: 100, maxDescriptorPairs: 100, maxTracks: 10,
  maxObservations: 20, maxResectionTrials: 4, minimumResectionTrials: 1,
  maxLocalRefinements: 1, maxRefinementIterations: 3,
  maxLinearEntries: 1000, maxSingularSweeps: 96,
};

const blocks: IAutoMovieRecoveryMapJointBlock[] = [{
  cameraRows: [[0], [0], [0], [5]],
  pointRows: [[2, 0, 0], [0, 3, 0], [0, 0, 4], [0, 0, 0]],
  right: [4, 9, 16, 25],
}];

function assertStep(actual: readonly number[], expected: readonly number[]): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, index) => assert.ok(Math.abs(value - expected[index]!) <= 1e-12));
}
