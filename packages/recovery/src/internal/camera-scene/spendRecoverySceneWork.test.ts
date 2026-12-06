import type {
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { spendRecoverySceneWork } from "./spendRecoverySceneWork";

describe("spendRecoverySceneWork", (): void => {
  test("charges each work category atomically within exact safe limits", (): void => {
    const budget: IAutoMovieRecoveryCameraSceneBudget = {
      maxPixels: 1,
      maxDescriptorPairs: 1,
      maxTracks: 1,
      maxObservations: 1,
      maxResectionTrials: 1,
      minimumResectionTrials: 1,
      maxLocalRefinements: 1,
      maxRefinementIterations: 4,
      maxLinearEntries: 1,
      maxSingularSweeps: 1,
      maxViews: 1,
      maxCameraAttempts: 2,
      maxTotalResectionTrials: 1,
      maxTriangulations: 1,
      maxJointFits: 3,
      maxLinearWork: 1,
      maxResidentLinearEntries: 1,
    };
    const work: IAutoMovieRecoverySceneWork = {
      cameraAttempts: 0,
      resectionTrials: 0,
      triangulations: 0,
      triangulationRefusals: 0,
      jointFits: 0,
      jointIterationAttempts: 0,
      linearWork: 0,
    };
    function refused(kind: "cameraAttempts" | "jointIterationAttempts", amount: number): string | null {
      try {
        spendRecoverySceneWork(work, budget, kind, amount);
        return null;
      } catch (error) {
        return error instanceof Error ? error.name : null;
      }
    }
    spendRecoverySceneWork(work, budget, "cameraAttempts", 2);
    assert.deepEqual([refused("cameraAttempts", 1), work.cameraAttempts], ["RecoverySceneBudget", 2], "past the camera limit");
    // Three fits of four iterations each.
    spendRecoverySceneWork(work, budget, "jointIterationAttempts", 12);
    assert.deepEqual(
      [refused("jointIterationAttempts", 1), work.jointIterationAttempts],
      ["RecoverySceneBudget", 12],
      "past the iteration limit",
    );
    work.cameraAttempts = 0;
    assert.equal(refused("cameraAttempts", -1), "RecoverySceneBudget", "a negative amount");
    spendRecoverySceneWork(work, budget, "cameraAttempts", 0);
    assert.equal(work.cameraAttempts, 0, "zero work is admissible");

    work.jointIterationAttempts = 0;
    budget.maxJointFits = Number.MAX_SAFE_INTEGER;
    budget.maxRefinementIterations = 2;
    spendRecoverySceneWork(work, budget, "jointIterationAttempts", 1);
    assert.equal(work.jointIterationAttempts, 1, "first safe iteration");
    spendRecoverySceneWork(work, budget, "jointIterationAttempts", Number.MAX_SAFE_INTEGER - 1);
    assert.deepEqual(
      [refused("jointIterationAttempts", 1), work.jointIterationAttempts],
      ["RecoverySceneBudget", Number.MAX_SAFE_INTEGER],
      "refuse the first unrepresentable counter without spending",
    );
    assert.deepEqual(
      [refused("jointIterationAttempts", 0), work.jointIterationAttempts],
      [null, Number.MAX_SAFE_INTEGER],
      "zero charge is admitted at the exact safe cap",
    );

    work.jointIterationAttempts = 0;
    budget.maxJointFits = 0;
    assert.deepEqual(
      [refused("jointIterationAttempts", 0), refused("jointIterationAttempts", 1), work.jointIterationAttempts],
      [null, "RecoverySceneBudget", 0],
      "zero effective limit admits only zero work",
    );
    const cases: [number, number][] = [
      [-1, 1],
      [1, -1],
      [-1, -1],
    ];
    for (const [fits, iterations] of cases) {
      budget.maxJointFits = fits;
      budget.maxRefinementIterations = iterations;
      assert.deepEqual(
        [refused("jointIterationAttempts", 1), work.jointIterationAttempts],
        ["RecoverySceneBudget", 0],
        `negative fit and iteration caps (${fits}, ${iterations}) refuse atomically`,
      );
    }
    spendRecoverySceneWork(work, budget, "cameraAttempts", 1);
    assert.equal(work.cameraAttempts, 1, "other categories use their own caps");
  });

  test("names the exhausted category and leaves the whole ledger intact after refusal", (): void => {
    const budget: IAutoMovieRecoveryCameraSceneBudget = {
      maxPixels: 100,
      maxDescriptorPairs: 100,
      maxTracks: 10,
      maxObservations: 20,
      maxResectionTrials: 4,
      minimumResectionTrials: 1,
      maxLocalRefinements: 1,
      maxRefinementIterations: 3,
      maxLinearEntries: 100,
      maxSingularSweeps: 10,
      maxViews: 4,
      maxCameraAttempts: 1,
      maxTotalResectionTrials: 4,
      maxTriangulations: 3,
      maxJointFits: 2,
      maxLinearWork: 50,
      maxResidentLinearEntries: 100,
    };
    const empty: IAutoMovieRecoverySceneWork = {
      cameraAttempts: 0,
      resectionTrials: 0,
      triangulations: 0,
      triangulationRefusals: 0,
      jointFits: 0,
      jointIterationAttempts: 0,
      linearWork: 0,
    };
    const work: IAutoMovieRecoverySceneWork = { ...empty };
    spendRecoverySceneWork(work, budget, "triangulations", 2);
    spendRecoverySceneWork(work, budget, "triangulations", 1);
    assert.deepEqual(work, { ...empty, triangulations: 3 }, "charges add up to the inclusive limit");
    assert.throws(
      () => spendRecoverySceneWork(work, budget, "triangulations", 1),
      { name: "RecoverySceneBudget", message: "camera-scene-budget: triangulations exhausted" },
    );
    assert.throws(
      () => spendRecoverySceneWork(work, budget, "linearWork", -1),
      { name: "RecoverySceneBudget", message: "camera-scene-budget: linearWork exhausted" },
    );
    assert.deepEqual(work, { ...empty, triangulations: 3 }, "refusals change no category");
  });
});
