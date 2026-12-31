import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryChartCollar } from "../contracts";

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

  test("restores both axes of a refused division before halving a thinner neighbour", (): void => {
    const input: Leaf[] = [
      leaf("wide", [Number.MIN_VALUE, 1, 0, 1]),
      leaf("thin", [0, Number.MIN_VALUE, 0, 1]),
    ];
    const trial = planRecoveryChartRefinement({
      leaves: input, maximumMm: [3, 2], toleranceMm: 1, maxPatches: 4, resting: new Set(),
    });
    assert.deepEqual(trial.splits, [{ leaf: "thin", axis: 1, parameter: 1 / 2 }]);
    assert.deepEqual(trial.requests, [{ leaf: "thin", touched: ["thin"] }]);
    assert.deepEqual([...trial.reasons], [["wide", "patches"]]);
    assert.equal(trial.refusals.length, 1);
    assert.equal(trial.refusals[0]!.path, "$input.maxLeaves");
    assert.deepEqual(input.map(({ id }) => id), ["wide", "thin"]);
  });

  test("admits each of 400 rectangles once for 100 requested quarterings", (): void => {
    let roots = 0;
    const grid = Array.from({ length: 400 }, (_, index): Leaf => {
      const x = index % 20, y = Math.floor(index / 20);
      return {
        id: String(index), level: 0,
        get root(): string { roots++; return String(index); },
        bounds: [x / 20, (x + 1) / 20, y / 20, (y + 1) / 20],
      };
    });
    const trial = planRecoveryChartRefinement({
      leaves: grid, maximumMm: grid.map((_, i) => i < 100 ? 2 : 0),
      toleranceMm: 1, maxPatches: 700, resting: new Set(),
    });
    assert.deepEqual(trial.refusals, []);
    assert.equal(trial.requests.length, 100);
    assert.equal(trial.splits.length, 300);
    // One validation and one snapshot read per original rectangle.
    assert.equal(roots, 800);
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

  for (const count of [32, 64])
    test(`reads only the descendants of each of ${count} marked cells`, (): void => {
      let reads: number = 0;
      const grid: Leaf[] = Array.from({ length: count }, (_, i): Leaf => {
        const bounds: Leaf["bounds"] = [i / count, (i + 1) / count, 0, 1];
        return {
          id: String(i), root: "sheet", level: 0,
          get bounds(): Leaf["bounds"] {
            ++reads;
            return bounds;
          },
        };
      });
      const result = planRecoveryChartRefinement({
        leaves: grid,
        maximumMm: grid.map(() => 2),
        toleranceMm: 1,
        maxPatches: 4 * count,
        resting: new Set(),
      });
      assert.deepEqual(result.refusals, []);
      assert.deepEqual(result.requests, grid.map(({ id }) => ({
        leaf: id, touched: [id, `${id}.0`, `${id}.1`],
      })));
      // Admission, snapshot, and the two midpoints of each original.
      assert.ok(reads <= 16 * count, `${reads} original bounds reads`);
    });
});
