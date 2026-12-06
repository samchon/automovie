import type { IAutoMovieRecoveryCameraSceneInput } from "@automovie/interface";

import { createRecoverySceneInput } from "../../../../../tooling/test-runner/src/support/recovery/createRecoverySceneInput";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
      admitRecoveryCameraScene(source).map((chart) => chart.matrix[0]),
      source.views.map((view) => view.camera.focalPx[0]),
    );
  });

  test("admits from three views up to the view budget", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assert.equal(admitRecoveryCameraScene({ ...source, views: source.views.slice(0, 3) }).length, 3, "three views");
    assert.throws(
      () => admitRecoveryCameraScene({ ...source, views: source.views.slice(0, 2) }),
      /at least three views/u,
      "two views",
    );
    assert.throws(
      () => admitRecoveryCameraScene({ ...source, budget: { ...source.budget, maxViews: 4 } }),
      /views exceed the view budget/u,
      "five views over four",
    );
  });

  test("refuses a view budget below three and every nonpositive incremental limit", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    const limits: (keyof IAutoMovieRecoveryCameraSceneInput["budget"])[] = [
      "maxViews",
      "maxCameraAttempts",
      "maxTotalResectionTrials",
      "maxTriangulations",
      "maxJointFits",
      "maxLinearWork",
      "maxResidentLinearEntries",
    ];
    for (const limit of limits)
      assert.throws(
        () => admitRecoveryCameraScene({ ...source, budget: { ...source.budget, [limit]: 0 } }),
        /invalid view or incremental work budget/u,
        limit,
      );
    assert.throws(
      () => admitRecoveryCameraScene({ ...source, views: source.views.slice(0, 3), budget: { ...source.budget, maxViews: 2 } }),
      /invalid view or incremental work budget/u,
      "two-view cap",
    );
  });

  test("bounds the seed pair and the whole set by their own pixel budgets", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assert.throws(
      () => admitRecoveryCameraScene({ ...source, seedBudget: { ...source.seedBudget, maxPixels: 11 } }),
      /seed pixels exceed/u,
    );
    assert.throws(() => admitRecoveryCameraScene({ ...source, budget: { ...source.budget, maxPixels: 29 } }), /aggregate pixels exceed/u);
  });

  test("admits the seed and map controls", (): void => {
    const source: IAutoMovieRecoveryCameraSceneInput = input();
    assert.throws(
      () => admitRecoveryCameraScene({ ...source, seedPolicy: { ...source.seedPolicy, samplingConfidence: 1 } }),
      /invalid seed policy/u,
    );
    assert.throws(
      () => admitRecoveryCameraScene({ ...source, budget: { ...source.budget, minimumResectionTrials: 600 } }),
      /invalid map budget/u,
    );
  });
});
