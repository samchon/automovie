import type {
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraPolicy,
} from "@automovie/interface";

import { createRecoveryMapInput } from "../../../../../tooling/test-runner/src/support/recovery/createRecoveryMapInput";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertRecoveryCameraSeedControls } from "./assertRecoveryCameraSeedControls";

describe("assertRecoveryCameraSeedControls", (): void => {
  const base: IAutoMovieRecoveryCameraMapInput = createRecoveryMapInput(1, 1);
  const policy: IAutoMovieRecoveryCameraPolicy = base.seedPolicy;
  const budget: IAutoMovieRecoveryCameraBudget = base.seedBudget;

  test("admits the closed upper ends of its fractions and the eight-point minimum", (): void => {
    const admitted: readonly Partial<IAutoMovieRecoveryCameraPolicy>[] = [
      { minimumInliers: 8 },
      { minimumInlierFraction: 1 },
      { minimumPositiveDepthFraction: 1 },
      { maximumHomographyOverlapFraction: 1 },
      { samplingSeed: 0 },
      { samplingSeed: 0xffffffff },
    ];
    for (const change of admitted)
      assert.doesNotThrow(() => assertRecoveryCameraSeedControls({ ...policy, ...change }, budget), JSON.stringify(change));
  });

  test("refuses each policy value outside its interval", (): void => {
    const refused: readonly Partial<IAutoMovieRecoveryCameraPolicy>[] = [
      { minimumCornerResponse: 0 },
      { suppressionRobustness: 1 },
      { descriptorDistanceRatio: 0 },
      { maximumSampsonErrorPx: 0 },
      { samplingConfidence: 1 },
      { samplingSeed: -1 },
      { samplingSeed: 0x100000000 },
      { minimumInliers: 7 },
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
    for (const change of refused)
      assert.throws(() => assertRecoveryCameraSeedControls({ ...policy, ...change }, budget), /invalid seed policy/u, JSON.stringify(change));
  });

  test("refuses a nonpositive limit and inverted feature or trial bounds", (): void => {
    for (const limit of Object.keys(budget) as (keyof IAutoMovieRecoveryCameraBudget)[])
      assert.throws(() => assertRecoveryCameraSeedControls(policy, { ...budget, [limit]: 0 }), /invalid seed budget/u, limit);
    assert.doesNotThrow(
      () => assertRecoveryCameraSeedControls(policy, { ...budget, maxFeatures: budget.maxCandidates, minimumRansacTrials: budget.maxRansacTrials }),
      "equal bounds",
    );
    assert.throws(
      () => assertRecoveryCameraSeedControls(policy, { ...budget, maxFeatures: budget.maxCandidates + 1 }),
      /invalid seed budget/u,
      "features over candidates",
    );
    assert.throws(
      () => assertRecoveryCameraSeedControls(policy, { ...budget, minimumRansacTrials: budget.maxRansacTrials + 1 }),
      /invalid seed budget/u,
      "minimum over maximum trials",
    );
  });
});
