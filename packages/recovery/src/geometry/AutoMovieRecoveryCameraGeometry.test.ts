import type {
  IAutoMovieRecoveryCameraResidualsScore,
  IAutoMovieRecoveryEpipolarMatrixFitting,
  IAutoMovieRecoveryHomographyFitting,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { createRecoveryMapNumericalFixture } from "../../../../tooling/test-runner/src/support/recovery/createRecoveryMapNumericalFixture";
import { recoveryStereoChart as chart } from "../../../../tooling/test-runner/src/support/recovery/recoveryStereoChart";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieRecoveryCameraGeometry,
  AutoMovieRecoveryCameraMap,
} from "../index";

describe("AutoMovieRecoveryCameraGeometry", (): void => {
  test(
    "calibrateEpipolarMatrix normalizes the pixel matrix and admits all four pose branches",
    (): void => {
      /**
       * These orthogonal input columns need no Jacobi rotation. The chart products,
       * normalization and sign comparisons use fewer than 64 rounded operations.
       */
      const tolerance: number = 64 * Number.EPSILON;
      const projected: ReturnType<typeof AutoMovieRecoveryCameraGeometry.calibrateEpipolarMatrix> =
        AutoMovieRecoveryCameraGeometry.calibrateEpipolarMatrix(
          [0, 0, 0, 0, 0, -2, 4, 0, -6],
          chart.first,
          chart.second,
          chart.budget.maxSingularSweeps,
        );
      const sign: number = projected.fundamental[6]! >= 0 ? 1 : -1;
      const alternated: number[] = [0, -1, 0, -1, 0, 0, 0, 0, -1];
      assert.ok(
        projected.fundamental.every((value: number, index: number): boolean =>
          nclose(
            value,
            (sign * chart.fundamental[index]!) / Math.sqrt(66),
            tolerance,
          ),
        ) &&
          nclose(
            projected.relativeProjectionDiscrepancy,
            Math.sqrt(1 / 10),
            tolerance,
          ),
        "normalized pixel matrix and projection discrepancy",
      );
      assert.equal(projected.poses.length, 4, "four poses");
      for (const rotation of [chart.pose.rotation, alternated])
        for (const side of [-1, 1])
          assert.ok(
            projected.poses.some(
              (pose: (typeof projected.poses)[number]): boolean =>
                pose.rotation.every((value: number, index: number): boolean =>
                  nclose(value, rotation[index]!, tolerance),
                ) &&
                nclose(pose.translation[0], side, tolerance) &&
                nclose(pose.translation[1], 0, tolerance) &&
                nclose(pose.translation[2], 0, tolerance),
            ),
            "both unit translations on each rotation branch",
          );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraGeometry.calibrateEpipolarMatrix(
            [1, 0, 0, 0, 0, 0, 0, 0, 0],
            chart.first,
            chart.second,
            chart.budget.maxSingularSweeps,
          ),
        /two resolved directions required/,
        "rank-one fundamental matrix",
      );
    },
  );

  test(
    "fitEpipolarMatrix recovers horizontal epipolar constraints from eight pairs",
    (): void => {
      const first: [number, number][] = [
        [0, 0],
        [10, 5],
        [20, -5],
        [-10, 15],
        [5, -20],
        [30, 10],
        [-25, -10],
        [15, 25],
      ];
      const shift: number[] = [3, 5, 2, 7, 4, 6, 1, 8];
      const second: [number, number][] = first.map(
        (point: [number, number], at: number): [number, number] => [
          point[0] + shift[at]!,
          point[1],
        ],
      );
      const fitted: IAutoMovieRecoveryEpipolarMatrixFitting.IResult =
        AutoMovieRecoveryCameraGeometry.fitEpipolarMatrix(first, second, 1e-9, 64);
      const m: number[] = fitted.matrix;
      assert.ok(nclose(Math.hypot(...m), 1, 1e-9), "unit norm");
      assert.ok(
        [0, 1, 2, 3, 4, 6, 8].every((at: number): boolean =>
          nclose(m[at]!, 0, 1e-6),
        ),
        "only the translation entries",
      );
      assert.ok(
        nclose(Math.abs(m[5]!), Math.SQRT1_2, 1e-6) &&
          nclose(m[5]! + m[7]!, 0, 1e-6),
        "equal and opposite entries",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraGeometry.fitEpipolarMatrix(
            first.slice(0, 7),
            second.slice(0, 7),
            1e-9,
            64,
          ),
        /at least eight paired points required/,
        "seven pairs",
      );
    },
  );

  test(
    "fitHomography recovers a pixel translation and refuses a three-point design",
    (): void => {
      const first: [number, number][] = [
        [0, 0],
        [100, 0],
        [100, 100],
        [0, 100],
      ];
      const second: [number, number][] = first.map(
        (point: [number, number]): [number, number] => [point[0] + 5, point[1] + 3],
      );
      const fitted: IAutoMovieRecoveryHomographyFitting.IResult =
        AutoMovieRecoveryCameraGeometry.fitHomography(first, second, 1e-8, 64);
      const m: number[] = fitted.matrix;
      const eps: number = 1e-9;
      assert.ok(
        nclose(Math.abs(m[0]!), 1 / Math.sqrt(37), eps) &&
          nclose(m[4]! / m[0]!, 1, eps) &&
          nclose(m[8]! / m[0]!, 1, eps) &&
          nclose(m[2]! / m[0]!, 5, eps) &&
          nclose(m[5]! / m[0]!, 3, eps) &&
          nclose(m[1]!, 0, eps) &&
          nclose(m[3]!, 0, eps) &&
          nclose(m[6]!, 0, eps) &&
          nclose(m[7]!, 0, eps),
        "the matrix is the translation up to scale",
      );
      const v: number[] = fitted.inverse;
      assert.ok(
        nclose(v[2]! / v[0]!, -5, eps) &&
          nclose(v[5]! / v[0]!, -3, eps) &&
          nclose(v[0]! * m[0]!, 1, eps),
        "the inverse undoes the shift",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraGeometry.fitHomography(
            first.slice(0, 3),
            second.slice(0, 3),
            1e-8,
            64,
          ),
        /at least four paired points required/,
        "three pairs",
      );
    },
  );

  test(
    "fitResectionDesign preserves pixel predictions under a change of world chart",
    (): void => {
      // The transformed world coordinates change the camera matrix while
      // leaving each physical pixel prediction fixed.
      const fixture: ReturnType<typeof createRecoveryMapNumericalFixture> =
        createRecoveryMapNumericalFixture();
      const chart: ReturnType<typeof AutoMovieRecoveryCameraMap.createCameraChart> =
        AutoMovieRecoveryCameraMap.createCameraChart(fixture.input.views[2]!);
      const pixels: [number, number][] = fixture.pixels[2]!.map(
        (pixel: [number, number], at: number): [number, number] => [
          pixel[0] + 0.05 * Math.sin(at + 1),
          pixel[1] + 0.05 * Math.cos(2 * at + 1),
        ],
      );
      const fitted: ReturnType<
        typeof AutoMovieRecoveryCameraGeometry.fitResectionDesign
      > = AutoMovieRecoveryCameraGeometry.fitResectionDesign(
        fixture.points,
        pixels,
        chart.inverse,
        fixture.input.policy,
        fixture.input.budget,
      );
      assert.ok(
        fitted.projectionError > 1e-5 &&
          fitted.projectionError <
            fixture.input.policy.maximumRotationProjectionError,
        "noise distinguishes projective and rigid blocks",
      );
      const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      const angle: number = 0.23;
      const rotated: number[] = [
        Math.cos(angle),
        0,
        Math.sin(angle),
        0,
        1,
        0,
        -Math.sin(angle),
        0,
        Math.cos(angle),
      ];
      const transforms: readonly [
        number,
        readonly number[],
        readonly [number, number, number],
      ][] = [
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
        const actual: IAutoMovieRecoveryMapPose =
          AutoMovieRecoveryCameraGeometry.fitResectionDesign(
            points,
            pixels,
            chart.inverse,
            fixture.input.policy,
            fixture.input.budget,
          ).pose;
        const expectedRotation: number[] = [0, 1, 2].flatMap(
          (row: number): number[] =>
            [0, 1, 2].map((col: number): number =>
              [0, 1, 2].reduce(
                (sum: number, inner: number): number =>
                  sum +
                  fitted.pose.rotation[3 * row + inner]! *
                    worldRotation[3 * col + inner]!,
                0,
              ),
            ),
        );
        const expectedTranslation: number[] = [0, 1, 2].map(
          (row: number): number =>
            scale * fitted.pose.translation[row]! -
            offset.reduce(
              (sum: number, value: number, col: number): number =>
                sum + expectedRotation[3 * row + col]! * value,
              0,
            ),
        );
        assert.ok(
          actual.rotation.every((value: number, at: number): boolean =>
            nclose(value, expectedRotation[at]!, 1e-7),
          ) &&
            actual.translation.every((value: number, at: number): boolean =>
              nclose(value, expectedTranslation[at]!, 1e-6),
            ),
          "noisy rigid estimate follows the world chart",
        );
        assert.ok(
          fixture.points.every(
            (point: [number, number, number], at: number): boolean => {
              const before: ReturnType<
                typeof AutoMovieRecoveryCameraMap.projectMapPoint
              > = AutoMovieRecoveryCameraMap.projectMapPoint(
                fitted.pose,
                point,
                chart.matrix,
              );
              const after: ReturnType<
                typeof AutoMovieRecoveryCameraMap.projectMapPoint
              > = AutoMovieRecoveryCameraMap.projectMapPoint(
                actual,
                points[at]!,
                chart.matrix,
              );
              return (
                before !== null &&
                after !== null &&
                before.pixel.every((value: number, axis: number): boolean =>
                  nclose(value, after.pixel[axis]!, 1e-5),
                )
              );
            },
          ),
          "same physical points keep their pixel predictions",
        );
      }
    },
  );

  test(
    "measureEpipolarErrors returns signed distances and refuses unpaired points",
    (): void => {
      const [error] = AutoMovieRecoveryCameraGeometry.measureEpipolarErrors(
        [0, 0, 0, 0, 0, -1, 0, 1, 0],
        [[0, 0]],
        [[0, 1]],
      );
      assert.ok(
        error !== null &&
          error !== undefined &&
          nclose(error.signedSampsonPx, -Math.SQRT1_2, 1e-12) &&
          error.symmetricPointLinePx === 1,
        "one pixel off",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryCameraGeometry.measureEpipolarErrors(
          new Array<number>(9).fill(0),
          [[0, 0]],
          [[0, 1]],
        ),
        [null],
        "no lines",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraGeometry.measureEpipolarErrors(
            [0, 0, 0, 0, 0, -1, 0, 1, 0],
            [],
            [[0, 0]],
          ),
        /paired points required/,
        "unpaired points",
      );
    },
  );

  test(
    "measureHomographyErrors measures symmetric transfer and represents undefined transfers",
    (): void => {
      const identity: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      const transfers: (number | null)[] =
        AutoMovieRecoveryCameraGeometry.measureHomographyErrors(
          { matrix: identity, inverse: identity },
          [[0, 0], [1, 1]],
          [[3, 4], [1, 1]],
        );
      assert.equal(transfers.length, 2, "transfer count");
      const [displaced, aligned] = transfers;
      assert.ok(
        displaced !== undefined &&
          displaced !== null &&
          nclose(displaced, 5, 1e-12),
        "the displaced pair is five pixels apart",
      );
      assert.ok(
        aligned !== undefined && aligned !== null && nclose(aligned, 0, 1e-12),
        "the aligned pair has no transfer error",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryCameraGeometry.measureHomographyErrors(
          { matrix: [1, 0, 0, 0, 1, 0, 0, 0, 0], inverse: identity },
          [[1, 2]],
          [[1, 2]],
        ),
        [null],
        "a transfer to infinity",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryCameraGeometry.measureHomographyErrors(
          { matrix: [Number.MAX_VALUE, ...identity.slice(1)], inverse: identity },
          [[2, 0]],
          [[0, 0]],
        ),
        [null],
        "an overflowing projective action has no transfer",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraGeometry.measureHomographyErrors(
            { matrix: identity, inverse: identity },
            [[0, 0]],
            [],
          ),
        /paired transfer points required/,
        "unpaired points",
      );
    },
  );

  test(
    "normalizeImagePoints centers and scales the square and refuses degenerate populations",
    (): void => {
      const result: ReturnType<typeof AutoMovieRecoveryCameraGeometry.normalizeImagePoints> =
        AutoMovieRecoveryCameraGeometry.normalizeImagePoints([
          [0, 0],
          [2, 0],
          [2, 2],
          [0, 2],
        ]);
      assert.ok(
        result.points.every(
          (point: readonly [number, number]): boolean =>
            nclose(Math.abs(point[0]), 1, 1e-15) &&
            nclose(Math.abs(point[1]), 1, 1e-15),
        ) &&
          result.transform.every((value: number, i: number): boolean =>
            nclose(value, [1, 0, -1, 0, 1, -1, 0, 0, 1][i]!, 1e-15),
          ),
        "the normalized square",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraGeometry.normalizeImagePoints([
            [3, 3],
            [3, 3],
          ]),
        /coincident or unrepresentable normalization/,
        "coincident points",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraGeometry.normalizeImagePoints([]),
        /empty point population/,
        "no point",
      );
    },
  );

  test(
    "requiredCameraTrials bounds sampling from the finite population",
    (): void => {
      assert.equal(
        AutoMovieRecoveryCameraGeometry.requiredCameraTrials(10, 5, 2, 0.99),
        Math.ceil(Math.log(0.01) / Math.log(7 / 9)),
        "the worked count",
      );
      assert.equal(
        AutoMovieRecoveryCameraGeometry.requiredCameraTrials(8, 8, 3, 0.99),
        1,
        "all inliers",
      );
      assert.equal(
        AutoMovieRecoveryCameraGeometry.requiredCameraTrials(10, 1, 2, 0.99),
        Infinity,
        "too few inliers",
      );
      assert.throws(
        (): number =>
          AutoMovieRecoveryCameraGeometry.requiredCameraTrials(10, 5, 2, 1),
        /counts and confidence required/,
        "certainty",
      );
    },
  );

  test(
    "sampleCameraIndices draws a repeatable subset without replacement",
    (): void => {
      const drawn: number[] = AutoMovieRecoveryCameraGeometry.sampleCameraIndices(
        20,
        4,
        7,
        1,
        3,
      );
      assert.ok(
        drawn.length === 4 &&
          new Set(drawn).size === 4 &&
          drawn.every((index: number): boolean => index >= 0 && index < 20),
        "four distinct indices inside the population",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryCameraGeometry.sampleCameraIndices(20, 4, 7, 1, 3),
        drawn,
        "reproducible",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryCameraGeometry.sampleCameraIndices(5, 5, 7, 1, 3).sort(
          (left: number, right: number): number => left - right,
        ),
        [0, 1, 2, 3, 4],
        "the whole population",
      );
      assert.throws(
        (): number[] =>
          AutoMovieRecoveryCameraGeometry.sampleCameraIndices(3, 4, 7, 1, 3),
        /admitted finite sample identity required/,
        "an oversized sample",
      );
    },
  );

  test(
    "scoreCameraResiduals selects inliers and reports their absolute quantiles",
    (): void => {
      const score: IAutoMovieRecoveryCameraResidualsScore.IResult =
        AutoMovieRecoveryCameraGeometry.scoreCameraResiduals(
          [0.5, -3, null, 1, -2, 4],
          3,
        );
      assert.ok(
        JSON.stringify(score.indices) === "[0,1,3,4]" &&
          nclose(score.medianPx!, 1.5, 1e-15) &&
          nclose(score.p90Px!, 2.7, 1e-15),
        "the supported residuals",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryCameraGeometry.scoreCameraResiduals([5, null], 3),
        { indices: [], medianPx: null, p90Px: null },
        "no support",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryCameraGeometry.scoreCameraResiduals([1], 0),
        /positive pixel threshold required/,
        "a zero threshold",
      );
    },
  );

  test(
    "selectCameraPose distinguishes a finite winner from a point at infinity",
    (): void => {
      function select(
        first: [number, number][],
        second: [number, number][],
      ): ReturnType<typeof AutoMovieRecoveryCameraGeometry.selectCameraPose> {
        return AutoMovieRecoveryCameraGeometry.selectCameraPose(
          chart.fundamental,
          first,
          second,
          chart.first,
          chart.second,
          chart.minimumRatio,
          chart.budget.maxSingularSweeps,
        );
      }
      const finite: ReturnType<typeof select> = select(
        [chart.firstPixel],
        [chart.secondPixel],
      );
      assert.ok(
        finite.uniqueWinner &&
          finite.positiveDepthFraction === 1 &&
          finite.allPositiveDepthCounts.length === 4 &&
          finite.allPositiveDepthCounts.filter(
            (count: number): boolean => count === 1,
          ).length === 1,
        "one winning branch",
      );
      assert.ok(
        finite.rotation.every((value: number, index: number): boolean =>
          nclose(value, chart.pose.rotation[index]!, chart.projectionTolerance),
        ) &&
          finite.translation.every((value: number, index: number): boolean =>
            nclose(
              value,
              chart.pose.translation[index]!,
              chart.projectionTolerance,
            ),
          ) &&
          finite.medianParallaxRadians !== null &&
          nclose(
            finite.medianParallaxRadians,
            Math.atan2(Math.sqrt(17), 19),
            chart.projectionTolerance,
          ),
        "winner and positive-ray summary",
      );
      const distant: ReturnType<typeof select> = select(
        [chart.firstPixel],
        [[-7, 5]],
      );
      assert.deepStrictEqual(
        [
          distant.uniqueWinner,
          distant.positiveDepthFraction,
          distant.medianParallaxRadians,
        ],
        [false, 0, null],
        "a tied count stays ambiguous",
      );
      assert.throws(
        (): unknown =>
          select([chart.firstPixel], []),
        /nonempty paired pose evidence required/,
        "unpaired data",
      );
    },
  );

  test(
    "triangulateCameraPoint recovers a finite stereo point and refuses unresolved transfers",
    (): void => {
      function solve(
        first: [number, number],
        second: [number, number],
        ratio: number = chart.minimumRatio,
      ): ReturnType<typeof AutoMovieRecoveryCameraGeometry.triangulateCameraPoint> {
        return AutoMovieRecoveryCameraGeometry.triangulateCameraPoint(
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
        AutoMovieRecoveryCameraGeometry.triangulateCameraPoint(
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
});
