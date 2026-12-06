import type { IAutoMovieRecoveryCameraPoseSelection } from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { recoveryStereoChart as chart } from "../../../../../tooling/test-runner/src/support/recovery/recoveryStereoChart";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectRecoveryCameraPose } from "./selectRecoveryCameraPose";

describe("selectRecoveryCameraPose", (): void => {
  function select(first: [number, number][], second: [number, number][]): IAutoMovieRecoveryCameraPoseSelection.IResult {
    return selectRecoveryCameraPose(
      chart.fundamental,
      first,
      second,
      chart.first,
      chart.second,
      chart.minimumRatio,
      chart.budget.maxSingularSweeps,
    );
  }

  test("selects the single branch with every point in front", (): void => {
    const finite = select([chart.firstPixel], [chart.secondPixel]);
    assert.equal(finite.uniqueWinner, true);
    assert.equal(finite.positiveDepthFraction, 1);
    assert.equal(finite.allPositiveDepthCounts.length, 4);
    assert.equal(finite.allPositiveDepthCounts.filter((count: number): boolean => count === 1).length, 1, "one winning branch");
    assert.ok(
      finite.rotation.every((value: number, index: number): boolean =>
        nclose(value, chart.pose.rotation[index]!, chart.projectionTolerance),
      ) &&
        finite.translation.every((value: number, index: number): boolean =>
          nclose(value, chart.pose.translation[index]!, chart.projectionTolerance),
        ),
      "winner",
    );
    assert.ok(
      finite.medianParallaxRadians !== null &&
        nclose(finite.medianParallaxRadians, Math.atan2(Math.sqrt(17), 19), chart.projectionTolerance),
      "positive-ray summary",
    );
  });

  test("keeps a point at infinity ambiguous", (): void => {
    const distant = select([chart.firstPixel], [[-7, 5]]);
    assert.deepEqual(
      [distant.uniqueWinner, distant.positiveDepthFraction, distant.medianParallaxRadians],
      [false, 0, null],
      "a tied count stays ambiguous",
    );
  });

  test("refuses unpaired data", (): void => {
    assert.throws(() => select([chart.firstPixel], []), /nonempty paired pose evidence required/u);
  });
});
