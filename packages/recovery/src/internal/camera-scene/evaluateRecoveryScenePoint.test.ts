import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryScenePointEvaluation,
} from "../contracts";

import { createRecoveryMapInput } from "../test/recovery/createRecoveryMapInput";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import { evaluateRecoveryScenePoint } from "./evaluateRecoveryScenePoint";

describe("evaluateRecoveryScenePoint", (): void => {
  // The point (1, 2, 4) projects to (3, 3) in the reference camera and to
  // (-5, 5) in the quarter-turned second camera, whose centre is (0, 1, 0).
  // The rays (1, 2, 4) and (1, 1, 4) meet at atan2(√17, 19).
  const point: [number, number, number] = [1, 2, 4];
  const poses = [recoveryStereoChart.identity, recoveryStereoChart.pose];
  const charts = [recoveryStereoChart.first, recoveryStereoChart.second];
  const policy: IAutoMovieRecoveryCameraMapPolicy = createRecoveryMapInput(1, 1).policy;
  function observations(second: [number, number] = recoveryStereoChart.secondPixel): IAutoMovieRecoveryMapObservation[] {
    return [
      { viewIndex: 0, featureIndex: 0, pixel: recoveryStereoChart.firstPixel },
      { viewIndex: 1, featureIndex: 0, pixel: second },
    ];
  }
  const parallax: number = Math.atan2(Math.sqrt(17), 19);

  test("accepts an exactly reprojected point with enough parallax", (): void => {
    const norms: number[] = [];
    const result: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(point, observations(), poses, charts, policy, (norm: number): void => {
      norms.push(norm);
    });
    assert.deepEqual([result.accepted, result.reasons, result.supportingViews, result.minimumDepth], [true, [], [0, 1], 4]);
    assert.ok(result.maximumReprojectionPx !== null && result.maximumReprojectionPx <= 1e-12, `${result.maximumReprojectionPx}`);
    assert.ok(result.acuteParallaxRadians !== null && Math.abs(result.acuteParallaxRadians - parallax) <= 1e-12, `${result.acuteParallaxRadians}`);
    assert.equal(norms.length, 2, "one observed norm per registered observation");
  });

  test("refuses reprojection above the gate and parallax below it", (): void => {
    // Three pixels exceed the 2 px gate.
    const far: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(point, observations([-2, 5]), poses, charts, policy);
    assert.deepEqual([far.accepted, far.reasons], [false, ["reprojection-error"]]);
    assert.ok(far.maximumReprojectionPx !== null && Math.abs(far.maximumReprojectionPx - 3) <= 1e-12, `${far.maximumReprojectionPx}`);
    const flat: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(point, observations(), poses, charts, {
      ...policy,
      minimumPointParallaxRadians: parallax + 1e-9,
    });
    assert.deepEqual(flat.reasons, ["low-point-parallax"]);
  });

  test("names every geometric deficiency of its observations", (): void => {
    const behind: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint([1, 2, -4], observations(), poses, charts, policy);
    assert.ok(behind.reasons.includes("nonpositive-depth") && behind.maximumReprojectionPx === null, behind.reasons.join());
    const unregistered: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(point, observations(), [recoveryStereoChart.identity, null], charts, policy);
    assert.deepEqual(unregistered.reasons, ["unregistered-observation", "low-point-parallax"]);
    assert.deepEqual([unregistered.maximumReprojectionPx, unregistered.acuteParallaxRadians], [null, null]);
    const repeated: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(
      point,
      [observations()[0], observations()[0]],
      poses,
      charts,
      policy,
    );
    assert.ok(repeated.reasons.includes("insufficient-distinct-observations"), repeated.reasons.join());
  });

  test("refuses NaN points, observation pixels, and policies without publishing 0 px error", (): void => {
    const nanPoint: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(
      [Number.NaN, 2, 4],
      observations(),
      poses,
      charts,
      policy,
    );
    assert.equal(nanPoint.accepted, false);
    assert.ok(nanPoint.reasons.includes("nonpositive-depth"));
    assert.equal(nanPoint.maximumReprojectionPx, null);
    assert.equal(nanPoint.minimumDepth, null);
    assert.equal(nanPoint.acuteParallaxRadians, null);

    const nanObs: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(
      point,
      observations([Number.NaN, 5]),
      poses,
      charts,
      policy,
    );
    assert.equal(nanObs.accepted, false);
    assert.ok(nanObs.reasons.includes("reprojection-error"));
    assert.equal(nanObs.maximumReprojectionPx, null);

    const nanPolicy: IAutoMovieRecoveryScenePointEvaluation = evaluateRecoveryScenePoint(
      point,
      observations(),
      poses,
      charts,
      { ...policy, maximumReprojectionErrorPx: Number.NaN },
    );
    assert.equal(nanPolicy.accepted, false);
    assert.ok(nanPolicy.reasons.includes("reprojection-error"));
  });
});
