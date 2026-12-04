import type {
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import {
  recoveryStereoChart as chart,
} from "../../../../tooling/test-runner/src/support/recovery/recoveryStereoChart";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieRecoveryTrackLineage } from "../index";

describe("AutoMovieRecoveryTrackLineage", (): void => {
  describe("feature tracks", (): void => {
    test("selects reciprocal nearest descriptors under exact comparison limits", (): void => {
      function feature(
        channel: number,
        x: number,
        y: number,
      ): Parameters<
        typeof AutoMovieRecoveryTrackLineage.matchImageFeatures
      >[0][number] {
        const descriptor: Float64Array = new Float64Array(128);
        descriptor[channel] = 1;
        return {
          point: [x, y],
          scale: 1,
          orientationRadians: 0,
          response: 1,
          descriptor,
        };
      }
      const first = [feature(0, 10, 20), feature(1, 30, 40)];
      const second = [feature(1, 31, 41), feature(0, 11, 21)];
      const matches: ReturnType<
        typeof AutoMovieRecoveryTrackLineage.matchImageFeatures
      > = AutoMovieRecoveryTrackLineage.matchImageFeatures(first, second, 0.8, 100);
      assert.equal(matches.length, 2, "two matches");
      assert.deepStrictEqual(
        [
          matches[0]!.firstIndex,
          matches[0]!.secondIndex,
          matches[1]!.firstIndex,
          matches[1]!.secondIndex,
        ],
        [0, 1, 1, 0],
        "first crosses to second",
      );
      assert.deepStrictEqual(matches[0]!.second, [11, 21], "pixel points");
      assert.equal(
        nclose(matches[0]!.squaredDescriptorDistance, 0, 0) &&
          nclose(matches[0]!.descriptorDistanceRatio, 0, 0),
        true,
        "exact descriptors",
      );
      assert.equal(
        AutoMovieRecoveryTrackLineage.matchImageFeatures(
          first,
          [feature(0, 11, 21), feature(0, 12, 22)],
          0.8,
          100,
        ).length,
        0,
        "repeated descriptors match nothing",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryTrackLineage.matchImageFeatures(first, second, 0.8, 3),
        "an exhausted pair budget",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryTrackLineage.matchImageFeatures(
          first,
          first.slice(0, 1),
          0.8,
          0,
        ),
        [],
        "singleton target uses no comparison budget",
      );
      const oneDirection = AutoMovieRecoveryTrackLineage.matchImageFeatures(
        first.slice(0, 1),
        second,
        0.8,
        2,
      );
      assert.deepStrictEqual(
        oneDirection.map((match) => [match.firstIndex, match.secondIndex]),
        [[0, 1]],
        "one source and two targets retain the best ranked pair",
      );
      assert.throws(
        (): unknown =>
          AutoMovieRecoveryTrackLineage.matchImageFeatures(
            first.slice(0, 1),
            second,
            0.8,
            1,
          ),
        "one source still needs both target distances",
      );
    });

    test("retains the registered gauge and reports untriangulable tracks", (): void => {
      const observations: IAutoMovieRecoveryMapObservation[] = [
        { viewIndex: 1, featureIndex: 0, pixel: chart.firstPixel },
        { viewIndex: 2, featureIndex: 7, pixel: [-3, 5] },
      ];
      const poses: (IAutoMovieRecoveryMapPose | null)[] = [
        null,
        chart.identity,
        { ...chart.pose, translation: [2, 0, 0] },
      ];
      const charts: Parameters<typeof AutoMovieRecoveryTrackLineage.triangulateSceneTrack>[2] = [
        chart.first,
        chart.first,
        chart.second,
      ];
      const policy: IAutoMovieRecoveryCameraMapPolicy = {
        maximumReprojectionErrorPx: 1 / 16,
        minimumPointParallaxDegrees: 1,
        minimumResectionInliers: 6,
        minimumResectionInlierFraction: 1 / 2,
        samplingConfidence: 1 / 2,
        samplingSeed: 1,
        minimumDesignSingularRatio: chart.minimumRatio,
        maximumDltNullRatio: 1 / 256,
        maximumRotationProjectionError: 1 / 16,
        lossScalePx: 1,
      };
      const good: ReturnType<typeof AutoMovieRecoveryTrackLineage.triangulateSceneTrack> =
        AutoMovieRecoveryTrackLineage.triangulateSceneTrack(
          observations,
          poses,
          charts,
          policy,
          chart.budget,
        );
      assert.deepStrictEqual(good.reasons, [], "no refusal");
      assert.equal(
        good.point !== null &&
          good.point.every((value: number, index: number): boolean =>
            nclose(value, [1, 2, 4][index]!, chart.projectionTolerance),
          ),
        true,
        "point uses the given metric baseline",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryTrackLineage.triangulateSceneTrack(
          [observations[0]!, observations[0]!],
          poses,
          charts,
          policy,
          chart.budget,
        ),
        { point: null, reasons: ["insufficient-distinct-point-observations"] },
        "two readings of the same view",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryTrackLineage.triangulateSceneTrack(
          observations,
          [null, chart.identity, null],
          charts,
          policy,
          chart.budget,
        ),
        { point: null, reasons: ["unregistered-point-observation"] },
        "unregistered view",
      );
      assert.deepStrictEqual(
        AutoMovieRecoveryTrackLineage.triangulateSceneTrack(
          observations,
          poses,
          charts,
          { ...policy, minimumPointParallaxDegrees: 45 },
          chart.budget,
        ),
        { point: null, reasons: ["low-point-parallax"] },
        "parallax floor rejects the measured angle",
      );
    });
  });
});
