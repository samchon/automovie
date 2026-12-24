import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryChartCollar } from "@automovie/interface";

import { planRecoveryChartRefinement } from "./planRecoveryChartRefinement";

type Leaf = IAutoMovieRecoveryChartCollar.IResult["leaves"][number];

describe("planRecoveryChartRefinement", (): void => {
  const leaf = (id: string, bounds: Leaf["bounds"]): Leaf => ({ id, root: id, level: 0, bounds });
  const leaves: Leaf[] = [leaf("left", [0, 1 / 2, 0, 1]), leaf("right", [1 / 2, 1, 0, 1])];
  const plan = (maximumMm: number[], maxPatches: number, resting: string[] = []) =>
    planRecoveryChartRefinement({ leaves, maximumMm, toleranceMm: 1, maxPatches, resting: new Set(resting) });

  test("halves each cell above the tolerance along both axes, worst first", (): void => {
    const both = plan([2, 3], 8);
    assert.deepEqual(both.requests.map((request) => request.leaf), ["right", "left"]);
    assert.deepEqual(both.splits.slice(0, 3), [
      { leaf: "right", axis: 0, parameter: 3 / 4 },
      { leaf: "right.0", axis: 1, parameter: 1 / 2 },
      { leaf: "right.1", axis: 1, parameter: 1 / 2 },
    ]);
    assert.equal(both.splits.length, 6);
    assert.equal(both.reasons.size, 0);
    // An error equal to the tolerance is within it.
    const one = plan([1, 3], 8);
    assert.deepEqual(one.requests, [{ leaf: "right", touched: ["right", "right.0", "right.1"] }]);
  });

  test("says why a cell above the tolerance is not divided", (): void => {
    const rested = plan([2, 3], 8, ["right"]);
    assert.deepEqual(rested.requests.map((request) => request.leaf), ["left"]);
    assert.deepEqual([...rested.reasons], [["right", "observations"]]);
    // Five cells have no room for a second division, so only the worst is divided.
    const full = plan([2, 3], 5);
    assert.deepEqual(full.requests.map((request) => request.leaf), ["right"]);
    assert.deepEqual([...full.reasons], [["left", "patches"]]);
    assert.equal(full.refusals[0]?.path, "$input.maxLeaves");
    const thin: Leaf[] = [leaf("wide", [Number.MIN_VALUE, 1, 0, 1]), leaf("thin", [0, Number.MIN_VALUE, 0, 1])];
    const halved = planRecoveryChartRefinement({
      leaves: thin, maximumMm: [0, 2], toleranceMm: 1, maxPatches: 8, resting: new Set(),
    });
    // The thin cell has no number between its sides, so only its length is halved.
    assert.deepEqual(halved.splits, [{ leaf: "thin", axis: 1, parameter: 1 / 2 }]);
  });
});
