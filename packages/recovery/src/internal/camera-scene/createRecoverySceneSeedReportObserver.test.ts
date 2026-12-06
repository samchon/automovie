import type {
  IAutoMovieRecoveryCameraSceneBudget,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryMapJointFit,
  IAutoMovieRecoverySceneWork,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoverySceneSeedReportObserver } from "./createRecoverySceneSeedReportObserver";

describe("createRecoverySceneSeedReportObserver", (): void => {
  const budget: IAutoMovieRecoveryCameraSceneBudget = {
    maxPixels: 1,
    maxDescriptorPairs: 1,
    maxTracks: 1,
    maxObservations: 1,
    maxResectionTrials: 1,
    minimumResectionTrials: 1,
    maxLocalRefinements: 1,
    maxRefinementIterations: 100,
    maxLinearEntries: 1,
    maxSingularSweeps: 1,
    maxViews: 3,
    maxCameraAttempts: 1,
    maxTotalResectionTrials: 1,
    maxTriangulations: 1,
    maxJointFits: 1,
    maxLinearWork: 96,
    maxResidentLinearEntries: 1,
  };
  const first: IAutoMovieRecoveryMapJointFit = Object.freeze({
    converged: false,
    termination: "iteration-budget",
    iterations: 1,
    acceptedSteps: 1,
    observationCount: 48,
    initialCost: 1,
    finalCost: 0.5,
    initialSquaredError: 2,
    finalSquaredError: 1,
    minimumCameraDesignRatio: 0.1,
    minimumPointDesignRatio: 0.2,
  });
  const second: IAutoMovieRecoveryMapJointFit = Object.freeze({
    ...first,
    converged: true,
    termination: "pixel-kkt",
    observationCount: 50,
    iterations: 2,
    acceptedSteps: 2,
    finalCost: 0.25,
  });

  function makeWork(): IAutoMovieRecoverySceneWork {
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

  function caughtName(call: () => void): string | null {
    try {
      call();
      return null;
    } catch (error: unknown) {
      return error instanceof Error ? error.name : null;
    }
  }

  test("retains a completed seed receipt after reporting work refuses", (): void => {
    const before: string = JSON.stringify({ first, second });
    const target: Pick<IAutoMovieRecoveryCameraSceneEstimate, "refusedSeedJoint"> = {};
    const work: IAutoMovieRecoverySceneWork = makeWork();
    const observer = createRecoverySceneSeedReportObserver(target, work, budget);
    assert.deepEqual([work.linearWork, target.refusedSeedJoint], [32, undefined], "setup precedes any report or paired observation");
    observer(24, 48, null);
    assert.deepEqual([work.linearWork, target.refusedSeedJoint], [96, undefined], "before-fit prepayment cannot fabricate a completed report");
    observer(24, 48, first);
    assert.deepEqual([work.linearWork, target.refusedSeedJoint === first], [96, true], "post-fit reference transfer needs no remaining budget");
    assert.equal(caughtName(() => observer(25, 50, first)), "RecoverySceneBudget");
    assert.deepEqual([work.linearWork, target.refusedSeedJoint === first], [96, true], "next precharge refusal preserves the earlier completed report");
    assert.equal(before, JSON.stringify({ first, second }));
  });

  test("transfers only the latest completed reference", (): void => {
    const before: string = JSON.stringify({ first, second });
    const repeated: Pick<IAutoMovieRecoveryCameraSceneEstimate, "refusedSeedJoint"> = {};
    const repeatedWork: IAutoMovieRecoverySceneWork = makeWork();
    const repeatedObserver = createRecoverySceneSeedReportObserver(repeated, repeatedWork, { ...budget, maxLinearWork: 160 });
    repeatedObserver(24, 48, null);
    repeatedObserver(24, 48, first);
    repeatedObserver(25, 50, first);
    assert.deepEqual([repeatedWork.linearWork, repeated.refusedSeedJoint === first], [160, true], "a nonnull previous report still enters the before phase");
    repeatedObserver(25, 50, second);
    assert.deepEqual(
      [repeated.refusedSeedJoint === second, Object.keys(repeated), repeatedWork.linearWork, JSON.stringify({ first, second })],
      [true, ["refusedSeedJoint"], 160, before],
      "only the latest completed reference transfers without input mutation",
    );
  });

  test("acquires nothing when setup or the first pair cannot be paid", (): void => {
    const setupTarget: Pick<IAutoMovieRecoveryCameraSceneEstimate, "refusedSeedJoint"> = {};
    const setupWork: IAutoMovieRecoverySceneWork = makeWork();
    assert.equal(
      caughtName(() => createRecoverySceneSeedReportObserver(setupTarget, setupWork, { ...budget, maxLinearWork: 31 })),
      "RecoverySceneBudget",
    );
    assert.deepEqual([setupWork.linearWork, setupTarget.refusedSeedJoint], [0, undefined], "failed setup acquires neither report nor consumed work");
    const pairTarget: Pick<IAutoMovieRecoveryCameraSceneEstimate, "refusedSeedJoint"> = {};
    const pairWork: IAutoMovieRecoverySceneWork = makeWork();
    const pairObserver = createRecoverySceneSeedReportObserver(pairTarget, pairWork, { ...budget, maxLinearWork: 95 });
    assert.equal(caughtName(() => pairObserver(24, 48, null)), "RecoverySceneBudget");
    assert.deepEqual([pairWork.linearWork, pairTarget.refusedSeedJoint], [32, undefined], "failed first-pair admission leaves only the prepaid setup prefix");
  });
});
