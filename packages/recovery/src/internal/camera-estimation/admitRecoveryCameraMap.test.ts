import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryCameraChartCreation, IAutoMovieRecoveryCameraMapInput } from "@automovie/interface";

import { assertRecoveryAdmissionFailure } from "../test/assertRecoveryAdmissionFailure";
import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { admitRecoveryCameraMap } from "./admitRecoveryCameraMap";

describe("admitRecoveryCameraMap", (): void => {
  // Three 2 x 3 views of six pixels each.
  function input(): IAutoMovieRecoveryCameraMapInput {
    const base: IAutoMovieRecoveryCameraMapInput = createRecoveryMapInput(2, 3);
    return {
      ...base,
      seedBudget: { ...base.seedBudget, maxPixels: 12 },
      budget: { ...base.budget, maxPixels: 24 },
    };
  }

  test("returns one chart per view in source order", (): void => {
    const source: IAutoMovieRecoveryCameraMapInput = input();
    assert.deepEqual(
      requireRecoveryValue(admitRecoveryCameraMap(source)).map((chart: IAutoMovieRecoveryCameraChartCreation.IResult): number => chart.matrix[4]!),
      source.views.map((view): number => view.camera.focalPx[1]),
    );
  });

  test("admits any number of views from two", (): void => {
    const source: IAutoMovieRecoveryCameraMapInput = input();
    for (const views of [source.views.slice(0, 2), [...source.views, { ...source.views[0]!, id: "view-3" }]])
      assert.equal(requireRecoveryValue(admitRecoveryCameraMap({ ...source, views })).length, views.length);
    assertRecoveryAdmissionFailure(admitRecoveryCameraMap({ ...source, views: source.views.slice(0, 1) }), /at least two views/u);
  });

  test("bounds any pair by the seed budget and all views by the map budget", (): void => {
    const source: IAutoMovieRecoveryCameraMapInput = input();
    assertRecoveryAdmissionFailure(
      admitRecoveryCameraMap({ ...source, seedBudget: { ...source.seedBudget, maxPixels: 11 } }),
      /seed pixels exceed/u,
    );
    assertRecoveryAdmissionFailure(admitRecoveryCameraMap({ ...source, budget: { ...source.budget, maxPixels: 17 } }), /aggregate pixels exceed/u);
  });

  test("gives the charts beside the names of seed and map controls without a meaning", (): void => {
    const source: IAutoMovieRecoveryCameraMapInput = input();
    const result = admitRecoveryCameraMap({
      ...source,
      seedPolicy: { ...source.seedPolicy, minimumInliers: 5 },
      policy: { ...source.policy, lossScalePx: 0 },
    });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map(({ path }) => path), ["$input.seedPolicy.minimumInliers", "$input.policy.lossScalePx"]);
    assert.deepEqual(result.value, requireRecoveryValue(admitRecoveryCameraMap(source)));
  });
});
