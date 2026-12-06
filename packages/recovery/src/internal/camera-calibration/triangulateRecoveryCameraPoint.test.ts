import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { recoveryStereoChart as chart } from "../../../../../tooling/test-runner/src/support/recovery/recoveryStereoChart";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { triangulateRecoveryCameraPoint } from "./triangulateRecoveryCameraPoint";

test(
  "triangulateCameraPoint recovers a finite stereo point and refuses unresolved transfers",
  (): void => {
    function solve(
      first: [number, number],
      second: [number, number],
      ratio: number = chart.minimumRatio,
    ): ReturnType<typeof triangulateRecoveryCameraPoint> {
      return triangulateRecoveryCameraPoint(
        first,
        second,
        chart.first,
        chart.second,
        chart.pose,
        ratio,
        chart.budget.maxSingularSweeps,
      );
    }
    const front: ReturnType<typeof solve> = solve(
      chart.firstPixel,
      chart.secondPixel,
    );
    const back: ReturnType<typeof solve> = solve([1, -5], [-1, -3]);
    assert.ok(
      front !== null &&
        front.positiveDepth &&
        [
          front.point[0],
          front.point[1],
          front.point[2],
          front.firstDepth,
          front.secondDepth,
          front.firstReprojectionPx,
          front.secondReprojectionPx,
          front.parallaxRadians,
        ].every((value: number, index: number): boolean =>
          nclose(
            value,
            [1, 2, 4, 4, 4, 0, 0, Math.atan2(Math.sqrt(17), 19)][index]!,
            chart.projectionTolerance,
          ),
        ),
      "calibrated front point and angle",
    );
    assert.ok(
      back !== null &&
        !back.positiveDepth &&
        [
          back.point[0],
          back.point[1],
          back.point[2],
          back.firstDepth,
          back.secondDepth,
        ].every((value: number, index: number): boolean =>
          nclose(value, [1, 2, -4, -4, -4][index]!, chart.projectionTolerance),
        ),
      "finite point behind both cameras",
    );
    assert.equal(solve(chart.firstPixel, [-7, 5]), null, "point at infinity");
    assert.equal(
      solve(chart.firstPixel, chart.secondPixel, 1),
      null,
      "rank below floor",
    );
    assert.equal(
      triangulateRecoveryCameraPoint(
        chart.firstPixel,
        chart.secondPixel,
        {
          ...chart.first,
          matrix: [
            Number.MAX_VALUE,
            0,
            Number.MAX_VALUE,
            ...chart.first.matrix.slice(3),
          ],
        },
        chart.second,
        chart.pose,
        chart.minimumRatio,
        chart.budget.maxSingularSweeps,
      ),
      null,
      "forward projection overflow transfers no point",
    );
  },
);
