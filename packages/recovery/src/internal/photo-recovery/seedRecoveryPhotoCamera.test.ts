import { nclose } from "@automovie/config";
import type { IAutoMovieRecoveryCameraChartCreation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRecoveryPhotoCalibration as Calibration } from "../../photo/AutoMovieRecoveryPhotoCalibration";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
import { recoveryStereoChart } from "../test/recovery/recoveryStereoChart";
import type { IRecoveryPhotoAnchor } from "./IRecoveryPhotoAnchor";
import type { IRecoveryPhotoSeed } from "./IRecoveryPhotoSeed";
import { seedRecoveryPhotoCamera } from "./seedRecoveryPhotoCamera";

describe("seedRecoveryPhotoCamera", (): void => {
  const rotation: number[] = [1, 0, 0, 0, -1, 0, 0, 0, -1];
  const head: IRecoveryPhotoAnchor = { site: [0, 1.6, 0], pixel: [500, 100] };
  const foot: IRecoveryPhotoAnchor = { site: [0, 0, 0], pixel: [500, 500] };
  const chart: IAutoMovieRecoveryCameraChartCreation.IResult = {
    matrix: [1000, 0, 500, 0, 1000, 300, 0, 0, 1],
    inverse: [0.001, 0, -0.5, 0, 0.001, -0.3, 0, 0, 1],
  };
  // The map SVD stops at a left correlation of 1e-12. Amplify by the
  // inverse ray ratio 5 and the 1000 px focal length for pixel checks.
  const tolerancePx: number = 5e-9;
  function seed(
    first: IRecoveryPhotoAnchor,
    second: IRecoveryPhotoAnchor,
    scaleSource: IRecoveryPhotoSeed["scaleSource"] = "standing-stature",
    trial: IAutoMovieRecoveryCameraChartCreation.IResult = chart,
  ): ReturnType<typeof seedRecoveryPhotoCamera> {
    return seedRecoveryPhotoCamera(trial, rotation, [first, second], scaleSource, 0.01, tolerancePx, recoveryStereoChart.budget);
  }

  test("recovers a planar seed without inferring metric scale from magnification", (): void => {
    // At f = 1000 px and h = 400 px, d = 2.5 times the posed height.
    for (const scale of [0.75, 1, 1.25]) {
      const scaleSource: IRecoveryPhotoSeed["scaleSource"] = scale === 1 ? "standing-stature" : "relative";
      const result: IRecoveryPhotoSeed = requireRecoveryValue(seed({ ...head, site: [0, 1.6 * scale, 0] }, foot, scaleSource));
      assert.equal(result.scaleSource, scaleSource);
      assert.ok(nclose(result.pose.translation[1], 0.8 * scale, 5e-12));
      assert.ok(nclose(result.pose.translation[2], 4 * scale, 5e-12));
      assert.ok(result.maximumErrorPx <= tolerancePx);
    }
    const longer: IRecoveryPhotoSeed = requireRecoveryValue(seed(foot, head, "standing-stature", {
      matrix: [2000, 0, 500, 0, 2000, 300, 0, 0, 1],
      inverse: [0.0005, 0, -0.25, 0, 0.0005, -0.15, 0, 0, 1],
    }));
    assert.ok(nclose(longer.pose.translation[2], 8, 1e-11));
  });

  test("an external orientation and two corrected points locate the camera only in the supplied units", (): void => {
    const input: Calibration.ILocation = {
      view: {
        width: 1000, height: 600,
        camera: {
          type: "pinhole", calibration: "supplied-intrinsics", distortion: "caller-corrected",
          focalPx: [1000, 1000], principalPointPx: [500, 300], skewPx: 0, uncertaintyPx: null,
        },
      },
      rotation, anchors: [head, foot], suppliedDistance: null,
      validation: { site: [0.4, 0.8, 0], pixel: [600, 300] },
      minimumRatio: 0.01, tolerancePx, budget: recoveryStereoChart.budget,
    };
    const found: Calibration.ISeed = requireRecoveryValue(Calibration.locate(input));
    assert.equal(found.suppliedDistance, null);
    assert.equal(found.rotationSource, "supplied");
    assert.equal(found.sensorUncertaintyPx, null);
    assert.ok(found.validationErrorPx <= tolerancePx);
    assert.ok(nclose(found.pose.translation[2], 4, 5e-12));
    // Both rays are unchanged. At the small scale fx / depth overflows,
    // but this registration needs the projected pixels alone.
    for (const scale of [1e-307, 1e200]) {
      const scaled: Calibration.ISeed = requireRecoveryValue(Calibration.locate({
        ...input, anchors: [{ ...head, site: [0, 1.6 * scale, 0] }, foot],
        validation: { ...input.validation, site: [0.4 * scale, 0.8 * scale, 0] },
      }));
      assert.ok(nclose(scaled.pose.translation[2] / scale, 4, 5e-12));
      assert.ok(scaled.maximumErrorPx <= tolerancePx);
    }
    assert.ok(!Calibration.locate({ ...input, view: { ...input.view, height: 500 } }).success);
    assert.ok(!Calibration.locate({ ...input, minimumRatio: NaN }).success);
    assert.ok(!Calibration.locate({ ...input, budget: { maxLinearEntries: 9, maxSingularSweeps: 32 } }).success);
    assert.ok(!Calibration.locate({ ...input, validation: foot }).success);
    const distance: Calibration.IDistance = {
      type: "standing-stature", revision: "measurement-1", distanceM: 1.6, uncertaintyM: 0.005,
    };
    assert.ok(!Calibration.locate({ ...input, suppliedDistance: { ...distance, distanceM: 1.5 } }).success);
    // A 1 px shift changes depth from 1600/400 to 1600/399 metres.
    const noisy: Calibration.ISeed = requireRecoveryValue(Calibration.locate({
      ...input, view: { ...input.view, camera: { ...input.view.camera, uncertaintyPx: 1 } },
      suppliedDistance: distance, tolerancePx: 1, anchors: [{ ...head, pixel: [500, 101] }, foot],
    }));
    assert.ok(nclose(noisy.pose.translation[2], 1600 / 399, 5e-12));
    assert.equal(noisy.sensorUncertaintyPx, 1);
    assert.deepEqual(noisy.suppliedDistance, distance);
    assert.ok(noisy.validationErrorPx > 0 && noisy.validationErrorPx < 1);
  });

  test("handles skew and two distinct depths away from the principal ray", (): void => {
    // R P + t = (1, -1, 4), R Q + t = (1, 1, 5).
    const result: IRecoveryPhotoSeed = requireRecoveryValue(seed(
      { site: [0, 2, 1], pixel: [725, 100] },
      { site: [0, 0, 0], pixel: [720, 460] },
      "registered-distance",
      {
        matrix: [1000, 100, 500, 0, 800, 300, 0, 0, 1],
        inverse: [0.001, -0.000125, -0.4625, 0, 0.00125, -0.375, 0, 0, 1],
      },
    ));
    assert.ok(result.pose.translation.every((v: number, i: number): boolean => nclose(v, [1, 1, 5][i]!, 1e-11)));
  });

  test("refuses coincident and weak rays, inconsistent pose and negative depths", (): void => {
    for (const [trial, reason] of [
      [{ ...head, pixel: foot.pixel }, /rank-degenerate/u],
      [{ ...head, pixel: [500, 499] }, /rank-degenerate/u],
      [{ ...head, pixel: [530, 100] }, /pixel tolerance/u],
      [{ ...head, pixel: [500, 900] }, /positive fitted depth/u],
      [{ ...head, site: foot.site }, /coincide/u],
      [{ ...head, pixel: [500, NaN] }, /finite/u],
      [{ ...head, site: [0, Infinity, 0] }, /finite/u],
    ] as const) {
      const result: ReturnType<typeof seedRecoveryPhotoCamera> = seed(trial, foot);
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.match(result.errors[0]!.reason, reason);
    }
  });

  test("rejects scale and reflection in the trial rotation", (): void => {
    for (const [factor, reason] of [[2, /orthonormal/u], [-1, /orientation/u]] as const) {
      const result: ReturnType<typeof seedRecoveryPhotoCamera> = seedRecoveryPhotoCamera(
        chart, [factor, ...rotation.slice(1)], [head, foot], "relative", 0.01, tolerancePx, recoveryStereoChart.budget,
      );
      assert.ok(!result.success);
      assert.match(result.errors[0]!.reason, reason);
    }
  });
});
