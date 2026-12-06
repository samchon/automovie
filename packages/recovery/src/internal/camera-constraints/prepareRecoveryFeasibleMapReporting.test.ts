import type {
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryFeasibleMapReporting,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import { AutoMovieRecoveryFeasibleCapacityError } from "../../observation/AutoMovieRecoveryFeasibleCapacityError";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryFeasibleMapReporting } from "./prepareRecoveryFeasibleMapReporting";

describe("prepareRecoveryFeasibleMapReporting", (): void => {
  // Two cameras and six landmarks seen twice retain 11000 entries; see the
  // prepareRecoveryFeasibleMapWork suite for the derivation.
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
  function options(resident: number): IAutoMovieRecoveryFeasibleJointOptions {
    return { directionBudget: { maxIterations: 1, maxEntries: 451, maxWork: 52202 }, maxResidentLinearEntries: resident };
  }

  test("reserves its own report slot when no capacity is supplied", (): void => {
    let charged: number = 0;
    // One 512-entry slot leaves exactly the 11000 retained entries to the fit.
    const result: IAutoMovieRecoveryFeasibleMapReporting = prepareRecoveryFeasibleMapReporting(
      poses,
      landmarks,
      intrinsics,
      budget,
      options(11512),
      (amount: number): void => {
        charged += amount;
      },
    );
    assert.deepEqual(result.reporting, { sceneEntries: 11000, fitEntries: 11000, reservedEntries: 512 });
    assert.equal(result.retained, 11000);
    // Landmark reads, the reservation, the capacity check and the transfer.
    assert.equal(charged, 24 + 256 + 64 + 1984);
  });

  test("refuses a fit whose retained arrays exceed the reporting remainder", (): void => {
    let reason: string | null = null;
    try {
      prepareRecoveryFeasibleMapReporting(poses, landmarks, intrinsics, budget, options(11511), (): void => {});
    } catch (error: unknown) {
      if (error instanceof AutoMovieRecoveryFeasibleCapacityError) reason = error.reason;
    }
    assert.equal(reason, "resident");
  });

  test("uses a supplied capacity without reserving again", (): void => {
    let charged: number = 0;
    const capacity = { sceneEntries: 20000, fitEntries: 11000, reservedEntries: 1024 };
    const result: IAutoMovieRecoveryFeasibleMapReporting = prepareRecoveryFeasibleMapReporting(
      poses,
      landmarks,
      intrinsics,
      budget,
      options(11512),
      (amount: number): void => {
        charged += amount;
      },
      capacity,
    );
    assert.equal(result.reporting, capacity);
    assert.equal(charged, 24 + 64 + 1984);
  });

  test("refuses a supplied capacity the fit does not own", (): void => {
    const cases = [
      { sceneEntries: 0, fitEntries: 0, reservedEntries: 512 },
      { sceneEntries: 10000, fitEntries: 11000, reservedEntries: 512 },
      { sceneEntries: 20000, fitEntries: 11001, reservedEntries: 512 },
      { sceneEntries: 20000, fitEntries: 11000, reservedEntries: 0 },
    ];
    for (const capacity of cases)
      assert.throws(
        () => prepareRecoveryFeasibleMapReporting(poses, landmarks, intrinsics, budget, options(11512), (): void => {}, capacity),
        /owned reporting capacity/u,
        JSON.stringify(capacity),
      );
  });
});
