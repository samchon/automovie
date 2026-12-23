import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryCameraChartCreation, IAutoMovieRecoveryCameraSceneInput } from "@automovie/interface";

import { createRecoverySceneInput } from "../test/recovery/createRecoverySceneInput";
import { assertRecoveryAdmissionFailure } from "../test/assertRecoveryAdmissionFailure";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { admitRecoveryCameraScene } from "./admitRecoveryCameraScene";

describe("admitRecoveryCameraScene", (): void => {
  // Five 2 x 3 views of six pixels each.
  function input(): IAutoMovieRecoveryCameraSceneInput {
    const base: IAutoMovieRecoveryCameraSceneInput = createRecoverySceneInput(2, 3);
    return {
      ...base,
      seedBudget: { ...base.seedBudget, maxPixels: 12 },
      budget: { ...base.budget, maxPixels: 30 },
    };
  }

  test("returns one chart per view in source order", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assert.deepEqual(
      requireRecoveryValue(admitRecoveryCameraScene(source)).map((chart: IAutoMovieRecoveryCameraChartCreation.IResult): number => chart.matrix[0]),
      source.views.map((view) => view.camera.focalPx[0]),
    );
  });

  test("admits from two views up to the view budget", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assert.equal(requireRecoveryValue(admitRecoveryCameraScene({ ...source, views: source.views.slice(0, 2) })).length, 2, "two views");
    assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, views: source.views.slice(0, 1) }),
      /at least two views/u,
      "one view",
    );
    assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, budget: { ...source.budget, maxViews: 4 } }),
      /views exceed the view budget/u,
      "five views over four",
    );
  });

  test("refuses a seed that is not two supplied views", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assert.equal(requireRecoveryValue(admitRecoveryCameraScene({ ...source, seedViews: [4, 0] })).length, 5);
    for (const seedViews of [[2, 2], [0, 5], [-1, 0]] as const)
      assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, seedViews }), /two different views/u, seedViews.join());
  });

  test("takes any number of views without a limit and refuses a senseless limit", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assert.equal(requireRecoveryValue(admitRecoveryCameraScene({ ...source, budget: { ...source.budget, maxViews: undefined } })).length, 5);
    for (const limit of [{ maxViews: 1 }, { maxSeedPairs: 0 }])
      assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, budget: { ...source.budget, ...limit } }),
        /invalid view or seed pair limit/u,
        Object.keys(limit).join(),
      );
  });

  test("takes a total of the run from one up", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    for (const field of ["maxCameraAttempts", "maxTotalResectionTrials", "maxTriangulations", "maxJointFits"]) {
      assert.ok(admitRecoveryCameraScene({ ...source, budget: { ...source.budget, [field]: 1 } }).success, field);
      assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, budget: { ...source.budget, [field]: 0 } }), /invalid total of the run/u, field);
    }
  });

  test("bounds the seed pair and the whole set by their own pixel budgets", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, seedBudget: { ...source.seedBudget, maxPixels: 11 } }),
      /seed pixels exceed/u,
    );
    assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, budget: { ...source.budget, maxPixels: 29 } }), /aggregate pixels exceed/u);
  });

  test("admits the seed and map controls", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, seedPolicy: { ...source.seedPolicy, samplingConfidence: 1 } }),
      /invalid seed policy/u,
    );
    assertRecoveryAdmissionFailure(admitRecoveryCameraScene({ ...source, budget: { ...source.budget, minimumResectionTrials: 600 } }),
      /invalid map budget/u,
    );
  });
});
