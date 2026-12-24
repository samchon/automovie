import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryResectionDesign,
  IAutoMovieRecoveryResectionDesignTrace,
} from "@automovie/interface";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoveryMapNumericalFixture } from "../test/recovery/createRecoveryMapNumericalFixture";
import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { fitRecoveryResectionDesign } from "./fitRecoveryResectionDesign";

describe("fitRecoveryResectionDesign", (): void => {
  test("preserves pixel predictions under a change of world chart", (): void => {
    // The transformed world coordinates change the camera matrix while
    // leaving each physical pixel prediction fixed.
    const fixture = createRecoveryMapNumericalFixture();
    const chart: IAutoMovieRecoveryCameraChartCreation.IResult = requireRecoveryValue(createRecoveryCameraChart(fixture.input.views[2]!));
    const pixels: [number, number][] = fixture.pixels[2]!.map(
      (pixel: [number, number], at: number): [number, number] => [
        pixel[0] + 0.05 * Math.sin(at + 1),
        pixel[1] + 0.05 * Math.cos(2 * at + 1),
      ],
    );
    const fitted: IAutoMovieRecoveryResectionDesign = fitRecoveryResectionDesign(
      fixture.points,
      pixels,
      chart.inverse,
      fixture.input.policy,
      fixture.input.budget,
    );
    assert.ok(fitted.rayError > 1e-5, "the noise keeps the points off their rays");
    const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const angle: number = 0.23;
    const rotated: number[] = [Math.cos(angle), 0, Math.sin(angle), 0, 1, 0, -Math.sin(angle), 0, Math.cos(angle)];
    const transforms: readonly [number, readonly number[], readonly [number, number, number]][] = [
      [1, identity, [3, -2, 1]],
      [2, identity, [0, 0, 0]],
      [2, identity, [3, -2, 1]],
      [1.7, rotated, [3, -2, 1]],
    ];
    for (const [scale, worldRotation, offset] of transforms) {
      const points: [number, number, number][] = fixture.points.map(
        (point: [number, number, number]): [number, number, number] => {
          function moved(row: number): number {
            return (
              scale *
                (worldRotation[3 * row]! * point[0] +
                  worldRotation[3 * row + 1]! * point[1] +
                  worldRotation[3 * row + 2]! * point[2]) +
              offset[row]!
            );
          }
          return [moved(0), moved(1), moved(2)];
        },
      );
      const actual: IAutoMovieRecoveryMapPose = fitRecoveryResectionDesign(
        points,
        pixels,
        chart.inverse,
        fixture.input.policy,
        fixture.input.budget,
      ).pose;
      const expectedRotation: number[] = [0, 1, 2].flatMap((row: number): number[] =>
        [0, 1, 2].map((col: number): number =>
          [0, 1, 2].reduce(
            (sum: number, inner: number): number =>
              sum + fitted.pose.rotation[3 * row + inner]! * worldRotation[3 * col + inner]!,
            0,
          ),
        ),
      );
      const expectedTranslation: number[] = [0, 1, 2].map(
        (row: number): number =>
          scale * fitted.pose.translation[row]! -
          offset.reduce((sum: number, value: number, col: number): number => sum + expectedRotation[3 * row + col]! * value, 0),
      );
      assert.ok(
        actual.rotation.every((value: number, at: number): boolean => nclose(value, expectedRotation[at]!, 1e-7)) &&
          actual.translation.every((value: number, at: number): boolean => nclose(value, expectedTranslation[at]!, 1e-6)),
        "noisy rigid estimate follows the world chart",
      );
      assert.ok(
        fixture.points.every((point: [number, number, number], at: number): boolean => {
          const before = projectRecoveryMapPoint(fitted.pose, point, chart.matrix);
          const after = projectRecoveryMapPoint(actual, points[at]!, chart.matrix);
          return (
            before !== null &&
            after !== null &&
            before.pixel.every((value: number, axis: number): boolean => nclose(value, after.pixel[axis]!, 1e-5))
          );
        }),
        "same physical points keep their pixel predictions",
      );
    }
  });

  test("places a camera from the four corners of a board", (): void => {
    const fixture = createRecoveryMapNumericalFixture();
    const truth: IAutoMovieRecoveryMapPose = fixture.poses[2]!;
    const chart: IAutoMovieRecoveryCameraChartCreation.IResult = requireRecoveryValue(createRecoveryCameraChart(fixture.input.views[2]!));
    const corners: [number, number, number][] = [[-1, -1, 9], [1, -1, 10], [1, 1, 10], [-1, 1, 9]];
    const trace: IAutoMovieRecoveryResectionDesignTrace = { stage: "admission" };
    const { pose, alternatives } = fitRecoveryResectionDesign(
      corners,
      corners.map((corner: [number, number, number]): [number, number] => projectRecoveryMapPoint(truth, corner, chart.matrix)!.pixel),
      chart.inverse,
      fixture.input.policy,
      fixture.input.budget,
      trace,
    );
    assert.ok(pose.rotation.every((value: number, at: number): boolean => nclose(value, truth.rotation[at]!, 1e-7)));
    assert.ok(pose.translation.every((value: number, at: number): boolean => nclose(value, truth.translation[at]!, 1e-6)));
    assert.equal(trace.stage, "complete");
    assert.equal(trace.poses!.length, 1 + alternatives.length);
  });

  test("refuses points on one line, which leave the camera free to turn", (): void => {
    const fixture = createRecoveryMapNumericalFixture();
    const chart: IAutoMovieRecoveryCameraChartCreation.IResult = requireRecoveryValue(createRecoveryCameraChart(fixture.input.views[2]!));
    const line: [number, number, number][] = Array.from({ length: 8 }, (_: unknown, at: number): [number, number, number] => [at / 4 - 1, at / 8, 9 + at / 6]);
    const trace: IAutoMovieRecoveryResectionDesignTrace = { stage: "admission" };
    assert.throws(
      (): unknown =>
        fitRecoveryResectionDesign(
          line,
          line.map((point: [number, number, number]): [number, number] =>
            projectRecoveryMapPoint(fixture.poses[2]!, point, chart.matrix)!.pixel,
          ),
          chart.inverse,
          fixture.input.policy,
          fixture.input.budget,
          trace,
        ),
      /rank-degenerate/u,
    );
    assert.equal(trace.stage, "search");
  });
});
