import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
} from "../contracts";

import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { triangulateRecoverySceneTrack } from "./triangulateRecoverySceneTrack";

describe("triangulateRecoverySceneTrack", (): void => {
  const observations: IAutoMovieRecoveryMapObservation[] = [
    { viewIndex: 1, featureIndex: 0, pixel: recoveryStereoChart.firstPixel },
    { viewIndex: 2, featureIndex: 7, pixel: [-3, 5] },
  ];
  const poses: (IAutoMovieRecoveryMapPose | null)[] = [null, recoveryStereoChart.identity, { ...recoveryStereoChart.pose, translation: [2, 0, 0] }];
  const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = [recoveryStereoChart.first, recoveryStereoChart.first, recoveryStereoChart.second];
  const policy: IAutoMovieRecoveryCameraMapPolicy = {
    maximumReprojectionErrorPx: 1 / 16,
    minimumPointParallaxRadians: Math.PI / 180,
    minimumResectionInliers: 6,
    minimumResectionInlierFraction: 1 / 2,
    samplingConfidence: 1 / 2,
    samplingSeed: 1,
    minimumDesignSingularRatio: recoveryStereoChart.minimumRatio,
    maximumDltNullRatio: 1 / 256,
    lossScalePx: 1,
  };

  test("retains the registered metric gauge", (): void => {
    const good = triangulateRecoverySceneTrack(observations, poses, charts, policy, recoveryStereoChart.budget);
    assert.deepEqual(good.reasons, [], "no refusal");
    assert.ok(good.point !== null);
    assert.ok(
      good.point.every((value: number, index: number): boolean =>
        nclose(value, [1, 2, 4][index]!, recoveryStereoChart.projectionTolerance),
      ),
      "point uses the given metric baseline",
    );
  });

  test("reports untriangulable tracks", (): void => {
    assert.deepEqual(
      triangulateRecoverySceneTrack([observations[0]!, observations[0]!], poses, charts, policy, recoveryStereoChart.budget),
      { point: null, reasons: ["insufficient-distinct-point-observations"] },
      "two readings of the same view",
    );
    assert.deepEqual(
      triangulateRecoverySceneTrack(observations, [null, recoveryStereoChart.identity, null], charts, policy, recoveryStereoChart.budget),
      { point: null, reasons: ["unregistered-point-observation"] },
      "unregistered view",
    );
    assert.deepEqual(
      triangulateRecoverySceneTrack(observations, poses, charts, { ...policy, minimumPointParallaxRadians: 45 }, recoveryStereoChart.budget),
      { point: null, reasons: ["low-point-parallax"] },
      "parallax floor rejects the measured angle",
    );
  });
});
