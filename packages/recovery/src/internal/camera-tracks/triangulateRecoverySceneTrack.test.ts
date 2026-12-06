import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { recoveryStereoChart as chart } from "../../../../../tooling/test-runner/src/support/recovery/recoveryStereoChart";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { triangulateRecoverySceneTrack } from "./triangulateRecoverySceneTrack";

describe("triangulateRecoverySceneTrack", (): void => {
  const observations: IAutoMovieRecoveryMapObservation[] = [
    { viewIndex: 1, featureIndex: 0, pixel: chart.firstPixel },
    { viewIndex: 2, featureIndex: 7, pixel: [-3, 5] },
  ];
  const poses: (IAutoMovieRecoveryMapPose | null)[] = [null, chart.identity, { ...chart.pose, translation: [2, 0, 0] }];
  const charts: IAutoMovieRecoveryCameraChartCreation.IResult[] = [chart.first, chart.first, chart.second];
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

  test("retains the registered metric gauge", (): void => {
    const good = triangulateRecoverySceneTrack(observations, poses, charts, policy, chart.budget);
    assert.deepEqual(good.reasons, [], "no refusal");
    assert.ok(good.point !== null);
    assert.ok(
      good.point.every((value: number, index: number): boolean =>
        nclose(value, [1, 2, 4][index]!, chart.projectionTolerance),
      ),
      "point uses the given metric baseline",
    );
  });

  test("reports untriangulable tracks", (): void => {
    assert.deepEqual(
      triangulateRecoverySceneTrack([observations[0]!, observations[0]!], poses, charts, policy, chart.budget),
      { point: null, reasons: ["insufficient-distinct-point-observations"] },
      "two readings of the same view",
    );
    assert.deepEqual(
      triangulateRecoverySceneTrack(observations, [null, chart.identity, null], charts, policy, chart.budget),
      { point: null, reasons: ["unregistered-point-observation"] },
      "unregistered view",
    );
    assert.deepEqual(
      triangulateRecoverySceneTrack(observations, poses, charts, { ...policy, minimumPointParallaxDegrees: 45 }, chart.budget),
      { point: null, reasons: ["low-point-parallax"] },
      "parallax floor rejects the measured angle",
    );
  });
});
