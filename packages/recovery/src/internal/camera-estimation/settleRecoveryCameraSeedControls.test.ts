import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { settleRecoveryCameraSeedControls } from "./settleRecoveryCameraSeedControls";

describe("settleRecoveryCameraSeedControls", (): void => {
  const base: IAutoMovieRecoveryCameraMapInput = createRecoveryMapInput(1, 1);
  const policy: IAutoMovieRecoveryCameraPolicy = base.seedPolicy;
  const budget: IAutoMovieRecoveryCameraBudget = base.seedBudget;

  /** The controls as settled, and the paths of the replaced ones. */
  function settle(
    policyChange: Partial<IAutoMovieRecoveryCameraPolicy>,
    budgetChange: Partial<IAutoMovieRecoveryCameraBudget> = {},
  ): { settled: ReturnType<typeof settleRecoveryCameraSeedControls>; paths: string[] } {
    const found: IAutoMovieRecoveryError.IAdmission[] = [];
    const settled = settleRecoveryCameraSeedControls(
      { ...policy, ...policyChange },
      { ...budget, ...budgetChange },
      found,
    );
    return { settled, paths: found.map(({ path }) => path) };
  }

  test("keeps the closed upper ends of its fractions and the least confirming support", (): void => {
    const kept: readonly Partial<IAutoMovieRecoveryCameraPolicy>[] = [
      { minimumInliers: 6 },
      { minimumInlierFraction: 1 },
      { minimumPositiveDepthFraction: 1 },
      { maximumHomographyOverlapFraction: 1 },
      { samplingSeed: 0 },
      { samplingSeed: 0xffffffff },
    ];
    for (const change of kept) {
      const { settled, paths } = settle(change);
      assert.deepEqual(paths, []);
      assert.deepEqual(settled, { policy: { ...policy, ...change }, budget });
    }
  });

  test("replaces each policy value outside its interval and names it", (): void => {
    const replaced: readonly Partial<IAutoMovieRecoveryCameraPolicy>[] = [
      { minimumFeatureContrast: 0 },
      { maximumFeatureEdgeRatio: 0.9 },
      { suppressionRobustness: 1 },
      { descriptorDistanceRatio: 0 },
      { maximumSampsonErrorPx: 0 },
      { samplingConfidence: 1 },
      { samplingSeed: -1 },
      { samplingSeed: 0x100000000 },
      { minimumInliers: 5 },
      { minimumInlierFraction: 0 },
      { minimumInlierFraction: 1.01 },
      { maximumMedianErrorPx: 0 },
      { maximumP90ErrorPx: 0 },
      { minimumPositiveDepthFraction: 0 },
      { minimumParallaxRadians: 0 },
      { maximumHomographyOverlapFraction: 0 },
      { maximumHomographyTransferPx: 0 },
      { minimumDesignSingularRatio: 0 },
      { refinementLossScalePx: 0 },
    ];
    for (const change of replaced) {
      const [name] = Object.keys(change);
      const { settled, paths } = settle(change);
      assert.deepEqual(paths, [`$input.policy.${name}`]);
      // What was assumed has a meaning itself.
      const again: IAutoMovieRecoveryError.IAdmission[] = [];
      assert.deepEqual(settleRecoveryCameraSeedControls(settled.policy, settled.budget, again), settled);
      assert.deepEqual(again, []);
    }
  });

  test("replaces a nonpositive limit and lowers a minimum above the trial cap", (): void => {
    for (const limit of Object.keys(budget))
      assert.deepEqual(settle({}, { [limit]: 0 }).paths, [`$input.budget.${limit}`]);
    assert.deepEqual(
      settle({}, { maxFeatures: budget.maxCandidates + 1, minimumRansacTrials: budget.maxRansacTrials }).paths,
      [],
      "candidates bound the features",
    );
    const lowered = settle({}, { minimumRansacTrials: budget.maxRansacTrials + 1 });
    assert.deepEqual(lowered.paths, ["$input.budget.minimumRansacTrials"]);
    assert.equal(lowered.settled.budget.minimumRansacTrials, budget.maxRansacTrials);
  });
});
