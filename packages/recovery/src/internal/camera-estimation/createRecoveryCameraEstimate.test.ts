import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryImageFeaturesMatching,
  IAutoMovieRecoveryMapPose,
} from "@automovie/interface";

import { createRecoveryMapNumericalFixture } from "../test/recovery/createRecoveryMapNumericalFixture";
import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { createRecoveryCameraEstimate } from "./createRecoveryCameraEstimate";
import { requireRecoveryValue } from "../test/requireRecoveryValue";

describe("createRecoveryCameraEstimate", (): void => {
  // The first camera is the world frame and the second sits at a unit
  // baseline, so the generating relative pose is the second pose itself.
  const fixture = createRecoveryMapNumericalFixture();
  const input: IAutoMovieRecoveryCameraPairInput = {
    schema: "automovie-recovery-camera-pair-v1",
    objectId: fixture.input.objectId,
    rigidity: fixture.input.rigidity,
    cohort: fixture.input.cohort,
    views: fixture.input.views.slice(0, 2),
    policy: fixture.input.seedPolicy,
    budget: fixture.input.seedBudget,
  };
  const charts: [IAutoMovieRecoveryCameraChartCreation.IResult, IAutoMovieRecoveryCameraChartCreation.IResult] = [
    requireRecoveryValue(createRecoveryCameraChart(input.views[0])),
    requireRecoveryValue(createRecoveryCameraChart(input.views[1])),
  ];
  const truth: IAutoMovieRecoveryMapPose = fixture.poses[1];

  /** Each artificial feature matches the same identity in the other view. */
  function matches(count: number): IAutoMovieRecoveryImageFeaturesMatching.IResult {
    return fixture.pixels[0].slice(0, count).map((first: [number, number], at: number) => ({
      firstIndex: at,
      secondIndex: at,
      first,
      second: fixture.pixels[1][at],
      squaredDescriptorDistance: 0,
      descriptorDistanceRatio: 0,
    }));
  }

  function estimate(count: number): IAutoMovieRecoveryCameraPairEstimate {
    return requireRecoveryValue(createRecoveryCameraEstimate(input, fixture.features.slice(0, 2), matches(count), charts, (): undefined => undefined));
  }

  test("qualifies the generating relative pose from exact correspondences", (): void => {
    const result: IAutoMovieRecoveryCameraPairEstimate = estimate(40);
    assert.equal(result.success, true, result.refusalReasons.join());
    assert.ok(
      result.pose !== null &&
        result.pose.rotation.every((value: number, at: number): boolean => Math.abs(value - truth.rotation[at]) <= 1e-7) &&
        result.pose.translation.every((value: number, at: number): boolean => Math.abs(value - truth.translation[at]) <= 1e-7),
      JSON.stringify(result.pose),
    );
    assert.ok(result.matches.every((match) => match.epipolarInlier), "every exact pair is an epipolar inlier");
    assert.equal(result.matches.length, 40);
  });

  test("refuses fewer than eight appearance matches before any geometry", (): void => {
    let checkpoints: number = 0;
    const result: IAutoMovieRecoveryCameraPairEstimate = requireRecoveryValue(createRecoveryCameraEstimate(
      input,
      fixture.features.slice(0, 2),
      matches(7),
      charts,
      (): undefined => {
        checkpoints++;
      },
    ));
    assert.deepEqual([result.success, result.refusalReasons, result.consensus, result.pose], [false, ["insufficient-appearance-matches"], null, null]);
    assert.equal(result.matches.length, 7, "the tentative matches are still reported");
    assert.equal(checkpoints, 0);
  });

  test("refuses support below the inlier minimum", (): void => {
    // Twelve exact pairs pass the eight-point solver but not the sixteen-inlier
    // minimum.
    const result: IAutoMovieRecoveryCameraPairEstimate = estimate(12);
    assert.equal(result.success, false);
    assert.ok(result.refusalReasons.includes("inlier-count"), result.refusalReasons.join());
  });
});
