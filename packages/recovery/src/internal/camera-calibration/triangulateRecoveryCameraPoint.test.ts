import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { triangulateRecoveryCameraPoint } from "./triangulateRecoveryCameraPoint";

test(
  "triangulateCameraPoint recovers a finite stereo point and refuses unresolved transfers",
  (): void => {
    function solve(
      first: [number, number],
      second: [number, number],
      ratio: number = recoveryStereoChart.minimumRatio,
    ): ReturnType<typeof triangulateRecoveryCameraPoint> {
      return triangulateRecoveryCameraPoint(
        first,
        second,
        recoveryStereoChart.first,
        recoveryStereoChart.second,
        recoveryStereoChart.pose,
        ratio,
        recoveryStereoChart.budget.maxSingularSweeps,
      );
    }
    const front: ReturnType<typeof solve> = solve(
      recoveryStereoChart.firstPixel,
      recoveryStereoChart.secondPixel,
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
            recoveryStereoChart.projectionTolerance,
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
          nclose(value, [1, 2, -4, -4, -4][index]!, recoveryStereoChart.projectionTolerance),
        ),
      "finite point behind both cameras",
    );
    assert.equal(solve(recoveryStereoChart.firstPixel, [-7, 5]), null, "point at infinity");
    assert.equal(
      solve(recoveryStereoChart.firstPixel, recoveryStereoChart.secondPixel, 1),
      null,
      "rank below floor",
    );
    assert.equal(
      triangulateRecoveryCameraPoint(
        recoveryStereoChart.firstPixel,
        recoveryStereoChart.secondPixel,
        {
          ...recoveryStereoChart.first,
          matrix: [
            Number.MAX_VALUE,
            0,
            Number.MAX_VALUE,
            ...recoveryStereoChart.first.matrix.slice(3),
          ],
        },
        recoveryStereoChart.second,
        recoveryStereoChart.pose,
        recoveryStereoChart.minimumRatio,
        recoveryStereoChart.budget.maxSingularSweeps,
      ),
      null,
      "forward projection overflow transfers no point",
    );
  },
);
