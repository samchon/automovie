import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";
import { fitRecoveryPhotoBoard } from "./fitRecoveryPhotoBoard";

test("an asked sampling confidence ends the trials and keeps the consensus", () => {
  let reads: number = 0;
  // Eight corners under one exact affine view, the last of them 50 pixels off.
  const sites: AutoMovieVector2Tuple[] = [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]];
  const corners: IRecoveryPhotoCorner[] = sites.map((site, at) => {
    const pixel: AutoMovieVector2Tuple = [320 + 100 * site[0] + (at === 7 ? 50 : 0), 240 + 100 * site[1]];
    return {
      get site() {
        ++reads;
        return site;
      },
      pixel,
    };
  });
  const policy: IRecoveryPhotoCalibrationPolicy = {
    model: "pinhole",
    supportPx: 1,
    minimumSupport: 0.5,
    lossPx: 1,
    tolerancePx: 1e-5,
    minimumRatio: 1e-5,
    maximumNullRatio: 0.05,
    gradientPx: 1e-10,
    seed: 79,
  };
  const budget: IRecoveryPhotoBoardBudget = {
    maxObservations: 8,
    maxResectionTrials: 64,
    maxRefinementIterations: 8,
    maxSingularSweeps: 64,
  };
  const all = fitRecoveryPhotoBoard(corners, 0, policy, budget);
  const unstopped: number = reads;
  reads = 0;
  const stopped = fitRecoveryPhotoBoard(corners, 0, { ...policy, samplingConfidence: 0.5 }, budget);
  assert.deepEqual(all.rejected, [7]);
  assert.deepEqual(stopped.rejected, [7]);
  assert.deepEqual(stopped.homography, all.homography);
  assert.ok(reads < unstopped / 2, `${reads} of ${unstopped} site reads`);
});
