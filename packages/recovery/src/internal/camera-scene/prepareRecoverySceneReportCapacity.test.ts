import type {
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoverySceneFeasibleRouting,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoverySceneReportCapacity } from "./prepareRecoverySceneReportCapacity";

describe("prepareRecoverySceneReportCapacity", (): void => {
  test("reserves one report per camera attempt plus the seed inside the execution limit", (): void => {
    const work: IAutoMovieRecoverySceneWork = ledger();
    const result: IAutoMovieRecoverySceneFeasibleRouting = prepareRecoverySceneReportCapacity(routing(1), work);
    // Two retained reports and the pending slot reserve 3 * 512 entries.
    assert.deepEqual(result.reporting, { sceneEntries: 2496, fitEntries: 1536, reservedEntries: 1536 });
    assert.equal(result.execution.maxResidentLinearEntries, 2496, "execution keeps only the remainder");
    assert.equal(work.linearWork, 256, "fixed reporting work");
  });

  test("leaves the declared limits and the fit request untouched", (): void => {
    const input: IAutoMovieRecoverySceneFeasibleRouting = routing(1);
    const result: IAutoMovieRecoverySceneFeasibleRouting = prepareRecoverySceneReportCapacity(input, ledger());
    assert.equal(input.execution.maxResidentLinearEntries, 4032, "input execution");
    assert.equal(result.declared, input.declared, "declared limits");
    assert.equal(result.feasible, input.feasible, "fit request");
  });

  test("refuses when the reports fill the execution limit, after charging", (): void => {
    const work: IAutoMovieRecoverySceneWork = ledger();
    // Eight attempts reserve 9 * 512 = 4608 entries, more than 4032.
    assert.throws(() => prepareRecoverySceneReportCapacity(routing(7), work), /resident/u);
    assert.equal(work.linearWork, 256);
  });

  test("refuses reporting work beyond the execution budget", (): void => {
    const work: IAutoMovieRecoverySceneWork = { ...ledger(), linearWork: 745 };
    assert.throws(() => prepareRecoverySceneReportCapacity(routing(1), work), { name: "RecoverySceneBudget" });
    assert.equal(work.linearWork, 745);
  });
});

function routing(cameraAttempts: number): IAutoMovieRecoverySceneFeasibleRouting {
  const declared: IAutoMovieRecoveryCameraSceneBudget = {
    maxPixels: 100,
    maxDescriptorPairs: 100,
    maxTracks: 10,
    maxObservations: 20,
    maxResectionTrials: 4,
    minimumResectionTrials: 1,
    maxLocalRefinements: 1,
    maxRefinementIterations: 3,
    maxLinearEntries: 1000,
    maxSingularSweeps: 96,
    maxViews: 4,
    maxCameraAttempts: cameraAttempts,
    maxTotalResectionTrials: 4,
    maxTriangulations: 3,
    maxJointFits: 2,
    maxLinearWork: 1000,
    maxResidentLinearEntries: 4096,
  };
  return {
    declared,
    execution: { ...declared, maxResidentLinearEntries: 4032 },
    feasible: {
      directionBudget: { maxIterations: 3, maxEntries: 100, maxWork: 100 },
      maxResidentLinearEntries: 2048,
    },
  };
}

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
