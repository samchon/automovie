import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryFeasibleJointOptions,
  IAutoMovieRecoveryMapJointResult,
  IAutoMovieRecoveryMapLandmark,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapProjection,
} from "@automovie/interface";

import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { createRecoveryMapNumericalFixture } from "../test/recovery/createRecoveryMapNumericalFixture";
import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { projectRecoveryMapPoint } from "../camera-calibration/projectRecoveryMapPoint";
import { refineRecoveryCameraMapFeasible } from "./refineRecoveryCameraMapFeasible";

describe("refineRecoveryCameraMapFeasible", (): void => {
  // Three generating cameras see all forty points at their exact pixels.
  const fixture = createRecoveryMapNumericalFixture();
  const intrinsics: number[][] = fixture.input.views.map((view: IAutoMovieRecoveryCameraView): number[] => requireRecoveryValue(createRecoveryCameraChart(view)).matrix);
  const { policy, budget } = fixture.input;
  const options: IAutoMovieRecoveryFeasibleJointOptions = {
    maxDirectionIterations: 100_000,
  };
  function landmarks(offset: number): IAutoMovieRecoveryMapLandmark[] {
    return Array.from(
      { length: 40 },
      (_: unknown, id: number): IAutoMovieRecoveryMapLandmark => ({
        id,
        point: [fixture.points[id][0] + offset, fixture.points[id][1] - offset, fixture.points[id][2] + offset],
        observations: [0, 1, 2].map((viewIndex: number): IAutoMovieRecoveryMapObservation => ({ viewIndex, featureIndex: id, pixel: [...fixture.pixels[viewIndex][id]] })),
      }),
    );
  }
  function refine(offset: number): IAutoMovieRecoveryMapJointResult {
    const result: ReturnType<typeof refineRecoveryCameraMapFeasible> =
      refineRecoveryCameraMapFeasible(fixture.poses, landmarks(offset), intrinsics, policy, budget, options, (): undefined => undefined);
    assert.ok(result.success);
    return result.value;
  }

  test("qualifies the exact map as a pixel KKT point without moving it", (): void => {
    const result: IAutoMovieRecoveryMapJointResult = refine(0);
    assert.deepEqual(
      [result.report.converged, result.report.termination, result.report.acceptedSteps, result.report.observationCount],
      [true, "pixel-kkt", 0, 120],
      JSON.stringify(result.report.feasible),
    );
    result.landmarks.forEach((landmark: IAutoMovieRecoveryMapLandmark): void =>
      assert.deepEqual(landmark.point, fixture.points[landmark.id], `point ${landmark.id}`),
    );
  });

  test("keeps every pixel disk and never raises the squared error from a perturbed start", (): void => {
    // A 0.05 mm offset reprojects far inside the 2 px disks.
    const result: IAutoMovieRecoveryMapJointResult = refine(0.00005);
    assert.ok(result.report.finalSquaredError <= result.report.initialSquaredError, `${result.report.finalSquaredError}`);
    assert.ok(result.report.acceptedSteps >= 1, result.report.termination);
    assert.deepEqual(result.poses[0], fixture.poses[0], "the first camera stays the gauge");
    for (const landmark of result.landmarks)
      for (const observation of landmark.observations) {
        const projection: IAutoMovieRecoveryMapProjection | null = projectRecoveryMapPoint(
          result.poses[observation.viewIndex],
          landmark.point,
          intrinsics[observation.viewIndex],
        );
        assert.ok(
          projection !== null &&
            Math.hypot(projection.pixel[0] - observation.pixel[0], projection.pixel[1] - observation.pixel[1]) <= policy.maximumReprojectionErrorPx,
          `point ${landmark.id} in view ${observation.viewIndex}`,
        );
      }
  });

  test("refuses a lagged metric without explicit SQP acceleration", (): void => {
    assert.throws(
      () =>
        refineRecoveryCameraMapFeasible(
          fixture.poses,
          landmarks(0),
          intrinsics,
          policy,
          budget,
          { ...options, laggedLagrangianMetric: true },
          (): undefined => undefined,
        ),
      /lagged metric requires explicit SQP acceleration/u,
    );
  });

  test("refuses a moved first camera, too few pixels and a count over its limit", (): void => {
    const run = (
      poses: Parameters<typeof refineRecoveryCameraMapFeasible>[0],
      points: IAutoMovieRecoveryMapLandmark[],
      limits: typeof budget,
    ): unknown => refineRecoveryCameraMapFeasible(poses, points, intrinsics, policy, limits, options, (): undefined => undefined);
    const moved: typeof fixture.poses = [{ ...fixture.poses[0]!, translation: [0, 0, 1] }, ...fixture.poses.slice(1)];
    assert.throws(() => run(moved, landmarks(0), budget), /identity first pose required/u);
    // Three points give 18 pixel coordinates for 11 + 9 unknowns.
    assert.throws(() => run(fixture.poses, landmarks(0).slice(0, 3), budget), { termination: "missingEvidence" });
    assert.throws(() => run(fixture.poses, landmarks(0), { ...budget, maxObservations: 119 }), { termination: "exhausted" });
    assert.throws(() => run(fixture.poses, landmarks(0), { ...budget, maxTracks: 39 }), { termination: "exhausted" });
  });
});
