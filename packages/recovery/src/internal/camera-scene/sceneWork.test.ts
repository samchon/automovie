import type {
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { spendRecoverySceneWork } from "./spendRecoverySceneWork";

describe("scene work charges", (): void => {
  test("admits an exact category limit and leaves the ledger intact after refusal", (): void => {
    const work: IAutoMovieRecoverySceneWork = ledger();
    spendRecoverySceneWork(work, budget, "triangulations", 2);
    spendRecoverySceneWork(work, budget, "triangulations", 1);
    assert.deepEqual(work, { ...ledger(), triangulations: 3 });
    assert.throws(
      () => spendRecoverySceneWork(work, budget, "triangulations", 1),
      { name: "RecoverySceneBudget", message: "camera-scene-budget: triangulations exhausted" },
    );
    assert.throws(
      () => spendRecoverySceneWork(work, budget, "linearWork", -1),
      { name: "RecoverySceneBudget", message: "camera-scene-budget: linearWork exhausted" },
    );
    assert.deepEqual(work, { ...ledger(), triangulations: 3 });
  });

  test("limits joint iterations by the product of the configured fit and iteration caps", (): void => {
    const work: IAutoMovieRecoverySceneWork = ledger();
    spendRecoverySceneWork(work, budget, "jointIterationAttempts", 6);
    assert.equal(work.jointIterationAttempts, 6);
    assert.equal(work.jointFits, 0);
    assert.throws(
      () => spendRecoverySceneWork(work, budget, "jointIterationAttempts", 1),
      /jointIterationAttempts exhausted/u,
    );
    assert.equal(work.jointIterationAttempts, 6);
  });
});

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

function ledger(): IAutoMovieRecoverySceneWork {
  return {
    cameraAttempts: 0,
    resectionTrials: 0,
    triangulations: 0,
    triangulationRefusals: 0,
    jointFits: 0,
    jointIterationAttempts: 0,
    linearWork: 0,
  };
}
