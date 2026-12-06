import type {
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryScenePointEvaluation,
} from "@automovie/interface";

import { createRecoveryMapInput } from "../../../../../tooling/test-runner/src/support/recovery/createRecoveryMapInput";
import { recoveryStereoChart as chart } from "../../../../../tooling/test-runner/src/support/recovery/recoveryStereoChart";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateRecoveryScenePoint } from "./evaluateRecoveryScenePoint";

describe("evaluateRecoveryScenePoint", (): void => {
  // The point (1, 2, 4) projects to (3, 3) in the reference camera and to
  // (-5, 5) in the quarter-turned second camera, whose centre is (0, 1, 0).
  // The rays (1, 2, 4) and (1, 1, 4) meet at atan2(√17, 19).
  const point: [number, number, number] = [1, 2, 4];
  const poses = [chart.identity, chart.pose];
  const charts = [chart.first, chart.second];
  const policy: IAutoMovieRecoveryCameraMapPolicy = createRecoveryMapInput(1, 1).policy;
  function observations(second: [number, number] = chart.secondPixel): IAutoMovieRecoveryMapObservation[] {
    return [
      { viewIndex: 0, featureIndex: 0, pixel: chart.firstPixel },
      { viewIndex: 1, featureIndex: 0, pixel: second },
    ];
  }
  const parallax: number = (Math.atan2(Math.sqrt(17), 19) * 180) / Math.PI;

  test("accepts an exactly reprojected point with enough parallax", (): void => {
    const norms: number[] = [];
    const result: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(point, observations(), poses, charts, policy, (norm: number): void => {
      norms.push(norm);
    });
    assert.deepEqual([result.accepted, result.reasons, result.supportingViews, result.minimumDepth], [true, [], [0, 1], 4]);
    assert.ok(result.maximumReprojectionPx !== null && result.maximumReprojectionPx <= 1e-12, `${result.maximumReprojectionPx}`);
    assert.ok(result.acuteParallaxDegrees !== null && Math.abs(result.acuteParallaxDegrees - parallax) <= 1e-12, `${result.acuteParallaxDegrees}`);
    assert.equal(norms.length, 2, "one observed norm per registered observation");
  });

  test("refuses reprojection above the gate and parallax below it", (): void => {
    // Three pixels exceed the 2 px gate.
    const far: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(point, observations([-2, 5]), poses, charts, policy);
    assert.deepEqual([far.accepted, far.reasons], [false, ["reprojection-error"]]);
    assert.ok(far.maximumReprojectionPx !== null && Math.abs(far.maximumReprojectionPx - 3) <= 1e-12, `${far.maximumReprojectionPx}`);
    const flat: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(point, observations(), poses, charts, {
      ...policy,
      minimumPointParallaxDegrees: parallax + 1e-9,
    });
    assert.deepEqual(flat.reasons, ["low-point-parallax"]);
  });

  test("names every geometric deficiency of its observations", (): void => {
    const behind: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint([1, 2, -4], observations(), poses, charts, policy);
    assert.ok(behind.reasons.includes("nonpositive-depth") && behind.maximumReprojectionPx === null, behind.reasons.join());
    const unregistered: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(point, observations(), [chart.identity, null], charts, policy);
    assert.deepEqual(unregistered.reasons, ["unregistered-observation", "low-point-parallax"]);
    assert.deepEqual([unregistered.maximumReprojectionPx, unregistered.acuteParallaxDegrees], [null, null]);
    const repeated: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(
      point,
      [observations()[0], observations()[0]],
      poses,
      charts,
      policy,
    );
    assert.ok(repeated.reasons.includes("insufficient-distinct-observations"), repeated.reasons.join());
  });
});
