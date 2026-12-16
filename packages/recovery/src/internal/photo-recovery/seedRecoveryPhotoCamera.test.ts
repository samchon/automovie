import { nclose } from "@automovie/config";
import type { IAutoMovieRecoveryCameraChartCreation } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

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
