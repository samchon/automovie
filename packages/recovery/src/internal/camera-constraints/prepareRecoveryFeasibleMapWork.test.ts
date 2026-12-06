import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryFeasibleMapWork,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import { AutoMovieRecoveryFeasibleCapacityError } from "../../observation/AutoMovieRecoveryFeasibleCapacityError";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryFeasibleMapWork } from "./prepareRecoveryFeasibleMapWork";

describe("prepareRecoveryFeasibleMapWork", (): void => {
  /*
   * Two cameras and six landmarks seen twice: 12 observations, 6 * 2 - 7 = 5
   * camera coordinates and 5 + 18 = 23 coordinates in all. The direction
   * program has 23 + 12 * 8 = 119 coefficients in 13 rows, so it stores
   * 2 * 119 + 3 * 13 + 2 * 23 + 128 = 451 entries and needs at least
   * 288 * 119 + 1058 * 13 + 137 * 23 + 1025 = 52202 work. The retained arrays
   * hold 24 * 12 * 25 + 24 * 25 + 24 * 6 * 9 + 16 * 23 + 192 + 64 * 21 = 11000
   * entries.
   */
  const poses: IAutoMovieRecoveryMapPose[] = [
    { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [0, 0, 0] },
    { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: [1, 0, 0] },
  ];
  const landmarks: IAutoMovieRecoveryMapLandmark[] = Array.from(
    { length: 6 },
    (_: unknown, id: number): IAutoMovieRecoveryMapLandmark => ({
      id,
      point: [id, 0, 4],
      observations: [0, 1].map((viewIndex: number): IAutoMovieRecoveryMapObservation => ({ viewIndex, featureIndex: id, pixel: [0, 0] })),
    }),
  );
  const intrinsics: number[][] = [
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 1],
  ];
  const budget: IAutoMovieRecoveryCameraMapBudget = {
    maxPixels: 1,
    maxDescriptorPairs: 1,
    maxTracks: 6,
    maxObservations: 12,
    maxResectionTrials: 1,
    minimumResectionTrials: 1,
    maxLocalRefinements: 1,
    maxRefinementIterations: 1,
    maxLinearEntries: 1,
    maxSingularSweeps: 1,
  };
  function options(resident: number, entries: number, work: number, adaptive?: true): IAutoMovieRecoveryFeasibleJointOptions {
    return {
      directionBudget: { maxIterations: 1, maxEntries: entries, maxWork: work },
      maxResidentLinearEntries: resident,
      adaptiveRegularization: adaptive,
    };
  }
  function reason(call: () => unknown): string | null {
    try {
      call();
      return null;
    } catch (error: unknown) {
      return error instanceof AutoMovieRecoveryFeasibleCapacityError ? error.reason : "core";
    }
  }

  test("sizes the population at its exact capacities and charges one read per landmark", (): void => {
    let charged: number = 0;
    const work: IAutoMovieRecoveryFeasibleMapWork = prepareRecoveryFeasibleMapWork(
      poses,
      landmarks,
      intrinsics,
      budget,
      options(11000, 451, 52202),
      (amount: number): void => {
        charged += amount;
      },
    );
    // Evaluation: 8 * 12 * 9 + 32 * 6 * 2²; model, with one sweep:
    // 12 * 12 * 9 + 8 * 12 * 25 + 12 * 6 * 9 + 4 * 30 * 25 + 4 * 125 + 54 * 18 + 512.
    assert.deepEqual(work, {
      observations: 12,
      cameraWidth: 5,
      width: 23,
      adaptive: false,
      agreementWork: 0,
      retained: 11000,
      evaluationWork: 1632,
      modelWork: 9328,
    });
    assert.equal(charged, 24);
  });

  test("adds the agreement storage and work only for adaptive regularization", (): void => {
    // 4 * 12 * 9 + 8 * 23 + 256 more entries; 32 * (12 * 9 + 23 + 6 + 1) work.
    const work: IAutoMovieRecoveryFeasibleMapWork = prepareRecoveryFeasibleMapWork(
      poses,
      landmarks,
      intrinsics,
      budget,
      options(11872, 451, 52202, true),
      (): void => {},
    );
    assert.deepEqual([work.adaptive, work.retained, work.agreementWork], [true, 11872, 4416]);
    assert.equal(reason(() => prepareRecoveryFeasibleMapWork(poses, landmarks, intrinsics, budget, options(11871, 451, 52202, true), (): void => {})), "resident");
  });

  test("names the first exhausted recoverable capacity", (): void => {
    const cases: readonly [IAutoMovieRecoveryFeasibleJointOptions, string][] = [
      [options(10999, 451, 52202), "resident"],
      [options(10999, 450, 52201), "resident"],
      [options(11000, 450, 52201), "direction-entries"],
      [options(11000, 451, 52201), "direction-work"],
    ];
    for (const [policy, expected] of cases)
      assert.equal(reason(() => prepareRecoveryFeasibleMapWork(poses, landmarks, intrinsics, budget, policy, (): void => {})), expected);
  });

  test("keeps malformed populations and the gauge as core errors even when capacity is short", (): void => {
    const small: IAutoMovieRecoveryFeasibleJointOptions = options(1, 1, 1);
    const shifted: IAutoMovieRecoveryMapPose[] = [{ ...poses[0], translation: [0, 0, 1] }, poses[1]];
    const cases: readonly [string, () => unknown][] = [
      ["five landmarks", () => prepareRecoveryFeasibleMapWork(poses, landmarks.slice(0, 5), intrinsics, budget, small, (): void => {})],
      ["one camera", () => prepareRecoveryFeasibleMapWork(poses.slice(0, 1), landmarks, intrinsics, budget, small, (): void => {})],
      ["tracks over budget", () => prepareRecoveryFeasibleMapWork(poses, landmarks, intrinsics, { ...budget, maxTracks: 5 }, small, (): void => {})],
      ["observations over budget", () => prepareRecoveryFeasibleMapWork(poses, landmarks, intrinsics, { ...budget, maxObservations: 11 }, small, (): void => {})],
      ["one calibration", () => prepareRecoveryFeasibleMapWork(poses, landmarks, intrinsics.slice(0, 1), budget, small, (): void => {})],
      ["a moved first camera", () => prepareRecoveryFeasibleMapWork(shifted, landmarks, intrinsics, budget, small, (): void => {})],
      ["zero direction iterations", () => prepareRecoveryFeasibleMapWork(poses, landmarks, intrinsics, budget, { ...small, directionBudget: { maxIterations: 0, maxEntries: 1, maxWork: 1 } }, (): void => {})],
    ];
    for (const [label, call] of cases) assert.equal(reason(call), "core", label);
  });
});
