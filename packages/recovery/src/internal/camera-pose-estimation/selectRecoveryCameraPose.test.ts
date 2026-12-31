import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";
import type { IAutoMovieRecoveryCameraPoseSelection } from "../contracts";

import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { selectRecoveryCameraPose } from "./selectRecoveryCameraPose";

describe("selectRecoveryCameraPose", (): void => {
  function select(first: [number, number][], second: [number, number][]): IAutoMovieRecoveryCameraPoseSelection.IResult {
    return selectRecoveryCameraPose(
      recoveryStereoChart.fundamental,
      first,
      second,
      recoveryStereoChart.first,
      recoveryStereoChart.second,
      recoveryStereoChart.minimumRatio,
      recoveryStereoChart.budget.maxSingularSweeps,
    );
  }

  test("leaves the winning rays in order without sorting all of their angles", (): void => {
    const counts: number[] = [];
    for (const size of [8, 16]) {
      const first = Array.from({ length: size }, () => recoveryStereoChart.firstPixel);
      const second = Array.from({ length: size }, () => recoveryStereoChart.secondPixel);
      const sort = vi.spyOn(Array.prototype, "sort");
      let result: IAutoMovieRecoveryCameraPoseSelection.IResult;
      try {
        result = select(first, second);
        counts.push(sort.mock.instances.filter((item) =>
          Array.isArray(item) && item.length === size).length);
      } finally {
        sort.mockRestore();
      }
      assert.equal(result.points.length, size);
      assert.ok(result.uniqueWinner);
      assert.ok(nclose(result.medianParallaxRadians!, Math.atan2(Math.sqrt(17), 19), recoveryStereoChart.projectionTolerance));
    }
    assert.deepEqual(counts, [0, 0]);
  });

  test("selects the single branch with every point in front", (): void => {
    const finite = select([recoveryStereoChart.firstPixel], [recoveryStereoChart.secondPixel]);
    assert.equal(finite.uniqueWinner, true);
    assert.equal(finite.positiveDepthFraction, 1);
    assert.equal(finite.allPositiveDepthCounts.length, 4);
    assert.equal(finite.allPositiveDepthCounts.filter((count: number): boolean => count === 1).length, 1, "one winning branch");
    assert.ok(
      finite.rotation.every((value: number, index: number): boolean =>
        nclose(value, recoveryStereoChart.pose.rotation[index]!, recoveryStereoChart.projectionTolerance),
      ) &&
        finite.translation.every((value: number, index: number): boolean =>
          nclose(value, recoveryStereoChart.pose.translation[index]!, recoveryStereoChart.projectionTolerance),
        ),
      "winner",
    );
    assert.ok(
      finite.medianParallaxRadians !== null &&
        nclose(finite.medianParallaxRadians, Math.atan2(Math.sqrt(17), 19), recoveryStereoChart.projectionTolerance),
      "positive-ray summary",
    );
  });

  test("keeps a point at infinity ambiguous", (): void => {
    const distant = select([recoveryStereoChart.firstPixel], [[-7, 5]]);
    assert.deepEqual(
      [distant.uniqueWinner, distant.positiveDepthFraction, distant.medianParallaxRadians],
      [false, 0, null],
      "a tied count stays ambiguous",
    );
  });

  test("refuses unpaired data", (): void => {
    assert.throws(() => select([recoveryStereoChart.firstPixel], []), /nonempty paired pose evidence required/u);
  });
});
