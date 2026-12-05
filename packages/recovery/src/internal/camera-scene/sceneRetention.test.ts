import type {
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareRecoveryFeasibleReportCapacity } from "../camera-constraints/prepareRecoveryFeasibleReportCapacity";
import { assertRecoverySceneLinearRetention } from "./assertRecoverySceneLinearRetention";
import { prepareRecoveryCheckpointReportCapacity } from "./prepareRecoveryCheckpointReportCapacity";
import { prepareRecoverySceneFeasibleRouting } from "./prepareRecoverySceneFeasibleRouting";
import { prepareRecoverySceneReportCapacity } from "./prepareRecoverySceneReportCapacity";

describe("camera scene resident work", (): void => {
  test("includes transient scalar entries and admits equality at the exact retained limit", (): void => {
    // Two cameras leave five gauge coordinates. The two observations, one
    // point, fixed scratch and extra work account for 288 + 400 + 108 + 64 + 100.
    assert.doesNotThrow(() => assertRecoverySceneLinearRetention(
      { ...budget, maxResidentLinearEntries: 960 }, 2, 2, 1, 100,
    ));
    assert.throws(
      () => assertRecoverySceneLinearRetention({ ...budget, maxResidentLinearEntries: 959 }, 2, 2, 1, 100),
      { name: "RecoverySceneBudget", message: "camera-scene-budget: retained linear scalar slots exhausted" },
    );
  });

  test("copies routed policies and reserves a separate report capacity for each admitted transaction", (): void => {
    const input: IAutoMovieRecoveryCameraSceneBudget = { ...budget };
    const options: IAutoMovieRecoveryFeasibleJointOptions = policy();
    const work: IAutoMovieRecoverySceneWork = ledger();
    const plan = prepareRecoverySceneFeasibleRouting(input, options, work);
    assert.equal(plan.declared.maxResidentLinearEntries, 4096);
    assert.equal(plan.execution.maxResidentLinearEntries, 4032);
    assert.equal(work.linearWork, 256);
    input.maxResidentLinearEntries = 100;
    options.directionBudget.maxIterations = 10;
    assert.equal(plan.declared.maxResidentLinearEntries, 4096);
    assert.equal(plan.feasible.directionBudget.maxIterations, 3);
    const reporting = prepareRecoverySceneReportCapacity(plan, work);
    assert.equal(work.linearWork, 512);
    assert.equal(reporting.execution.maxResidentLinearEntries, 2496);
    assert.deepEqual(reporting.reporting, {
      sceneEntries: 2496, fitEntries: 1536, reservedEntries: 1536,
    });
  });

  test("requires the original identity camera for a direct checkpoint and charges refused work", (): void => {
    const pose: IAutoMovieRecoveryMapPose = {
      rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 0],
    };
    const work: IAutoMovieRecoverySceneWork = ledger();
    const report = prepareRecoveryCheckpointReportCapacity(pose, budget, policy(), work);
    assert.deepEqual(report.reporting, { sceneEntries: 3584, fitEntries: 1536, reservedEntries: 512 });
    assert.equal(work.linearWork, 256);
    assert.throws(
      () => prepareRecoveryCheckpointReportCapacity({ ...pose, translation: [1, 0, 0] }, budget, policy(), work),
      /identity gauge required/u,
    );
    assert.equal(work.linearWork, 512);
    assert.throws(() => prepareRecoveryFeasibleReportCapacity(512, 1024, 0), /resident/u);
  });
});

const budget: IAutoMovieRecoveryCameraSceneBudget = {
  maxPixels: 100, maxDescriptorPairs: 100, maxTracks: 10, maxObservations: 20,
  maxResectionTrials: 4, minimumResectionTrials: 1, maxLocalRefinements: 1,
  maxRefinementIterations: 3, maxLinearEntries: 1000, maxSingularSweeps: 96,
  maxViews: 4, maxCameraAttempts: 1, maxTotalResectionTrials: 4,
  maxTriangulations: 3, maxJointFits: 2, maxLinearWork: 1000,
  maxResidentLinearEntries: 4096,
};

function policy(): IAutoMovieRecoveryFeasibleJointOptions {
  return {
    directionBudget: { maxIterations: 3, maxEntries: 100, maxWork: 100 },
    maxResidentLinearEntries: 2048,
  };
}

function ledger(): IAutoMovieRecoverySceneWork {
  return {
    cameraAttempts: 0, resectionTrials: 0, triangulations: 0,
    triangulationRefusals: 0, jointFits: 0, jointIterationAttempts: 0,
    linearWork: 0,
  };
}
