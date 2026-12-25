import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { settleRecoveryCameraMapControls } from "./settleRecoveryCameraMapControls";

describe("settleRecoveryCameraMapControls", (): void => {
  const base: IAutoMovieRecoveryCameraMapInput = createRecoveryMapInput(1, 1);
  const policy: IAutoMovieRecoveryCameraMapPolicy = base.policy;
  const budget: IAutoMovieRecoveryCameraMapBudget = base.budget;

  /** The controls as settled, and the paths of the replaced ones. */
  function settle(
    policyChange: Partial<IAutoMovieRecoveryCameraMapPolicy>,
    budgetChange: Partial<IAutoMovieRecoveryCameraMapBudget> = {},
  ): { settled: ReturnType<typeof settleRecoveryCameraMapControls>; paths: string[] } {
    const found: IAutoMovieRecoveryError.IAdmission[] = [];
    const settled = settleRecoveryCameraMapControls(
      { ...policy, ...policyChange },
      { ...budget, ...budgetChange },
      found,
    );
    return { settled, paths: found.map(({ path }) => path) };
  }

  test("keeps each policy boundary that stays inside its interval", (): void => {
    const kept: readonly Partial<IAutoMovieRecoveryCameraMapPolicy>[] = [
      { minimumResectionInliers: 4 },
      { minimumResectionInlierFraction: 1 },
      { samplingSeed: 0 },
      { samplingSeed: 0xffffffff },
      { maximumDltNullRatio: 0 },
      { minimumPointParallaxRadians: 1.5707 },
    ];
    for (const change of kept) {
      const { settled, paths } = settle(change);
      assert.deepEqual(paths, []);
      assert.deepEqual(settled, { policy: { ...policy, ...change }, budget });
    }
  });

  test("replaces each policy value outside its interval and names it", (): void => {
    const replaced: readonly Partial<IAutoMovieRecoveryCameraMapPolicy>[] = [
      { maximumReprojectionErrorPx: 0 },
      { minimumPointParallaxRadians: 0 },
      { minimumPointParallaxRadians: Math.PI / 2 },
      { minimumResectionInliers: 3 },
      { minimumResectionInlierFraction: 0 },
      { minimumResectionInlierFraction: 1.5 },
      { samplingConfidence: 0 },
      { samplingConfidence: 1 },
      { samplingSeed: -1 },
      { samplingSeed: 0x100000000 },
      { minimumDesignSingularRatio: 1 },
      { maximumDltNullRatio: -0.1 },
      { maximumDltNullRatio: 1 },
      { lossScalePx: 0 },
    ];
    for (const change of replaced) {
      const [name] = Object.keys(change);
      const { settled, paths } = settle(change);
      assert.deepEqual(paths, [`$input.policy.${name}`]);
      // What was assumed has a meaning itself.
      assert.deepEqual(settle(settled.policy, settled.budget), { settled, paths: [] });
    }
  });

  test("replaces a nonpositive limit and lowers a minimum above the resection cap", (): void => {
    for (const limit of Object.keys(budget)) {
      const { settled, paths } = settle({}, { [limit]: 0 });
      assert.deepEqual(paths, [`$input.budget.${limit}`]);
      assert.deepEqual(settle(settled.policy, settled.budget), { settled, paths: [] });
    }
    for (const limit of ["maxLinearEntries", "maxResidentLinearEntries"] as const) {
      const { settled, paths } = settle({}, { [limit]: 0 });
      assert.deepEqual(paths, [`$input.budget.${limit}`]);
      assert.equal(settled.budget[limit], undefined, "an optional limit is lifted");
    }
    const cap: number = budget.maxResectionTrials;
    assert.deepEqual(settle({}, { minimumResectionTrials: cap }).paths, []);
    const lowered = settle({}, { minimumResectionTrials: cap + 1 });
    assert.deepEqual(lowered.paths, ["$input.budget.minimumResectionTrials"]);
    assert.equal(lowered.settled.budget.minimumResectionTrials, cap);
  });
});
