import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { sampleRecoveryCameraIndices } from "../image-calibration/sampleRecoveryCameraIndices";
import type { IRecoveryPhotoBoardBudget } from "./IRecoveryPhotoBoardBudget";
import type { IRecoveryPhotoCalibrationPolicy } from "./IRecoveryPhotoCalibrationPolicy";
import type { IRecoveryPhotoCorner } from "./IRecoveryPhotoCorner";
import { fitRecoveryPhotoBoard } from "./fitRecoveryPhotoBoard";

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

/** Corners under one exact affine view, the last of them 50 pixels off. */
const viewCorners = (
  sites: readonly AutoMovieVector2Tuple[],
  read: () => void,
): IRecoveryPhotoCorner[] =>
  sites.map((site, at) => {
    const pixel: AutoMovieVector2Tuple = [640 + 100 * site[0] + (at === 7 ? 50 : 0), 640 + 100 * site[1]];
    return {
      get site() {
        read();
        return site;
      },
      pixel,
    };
  });

test("an asked sampling confidence ends the trials and keeps the consensus", () => {
  let reads: number = 0;
  // Eight points of one circle. No three lie on a line, so every four fix a
  // homography and no wrong one holds more than its own four.
  const corners = viewCorners(
    [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-4, 3], [-5, 0], [0, -5]],
    () => ++reads,
  );
  const all = fitRecoveryPhotoBoard(corners, 0, policy, budget);
  const unstopped: number = reads;
  reads = 0;
  const stopped = fitRecoveryPhotoBoard(corners, 0, { ...policy, samplingConfidence: 0.5 }, budget);
  assert.deepEqual(all.rejected, [7]);
  assert.deepEqual(stopped.rejected, [7]);
  assert.deepEqual(stopped.homography, all.homography);
  assert.ok(reads < unstopped / 2, `${reads} of ${unstopped} site reads`);
});

test("keeps ordered accepted corners and exact rejected indices for any bad corner", () => {
  const sites: AutoMovieVector2Tuple[] = [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-4, 3], [-5, 0], [0, -5]];
  for (const badAt of [2, 7]) {
    const corners: IRecoveryPhotoCorner[] = sites.map((site, at) => ({
      site,
      pixel: [640 + 100 * site[0] + (at === badAt ? 50 : 0), 640 + 100 * site[1]],
    }));
    const fit = fitRecoveryPhotoBoard(corners, 0, policy, budget);
    assert.deepEqual(fit.rejected, [badAt]);
    assert.deepEqual(fit.corners.map(({ site }) => site), sites.filter((_, at) => at !== badAt));
  }
});

test("accepts inclusive sampling confidence endpoints with one wrong corner", () => {
  const sites: AutoMovieVector2Tuple[] = [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-4, 3], [-5, 0], [0, -5]];
  function run(confidence?: number): { fit: ReturnType<typeof fitRecoveryPhotoBoard>; reads: number } {
    let reads = 0;
    const corners = viewCorners(sites, () => ++reads);
    const fit = fitRecoveryPhotoBoard(
      corners, 0,
      confidence === undefined ? policy : { ...policy, samplingConfidence: confidence },
      budget,
    );
    return { fit, reads };
  }
  const all = run();
  const zero = run(0);
  const middle = run(0.75);
  const certain = run(1);
  assert.deepEqual(all.fit.rejected, [7]);
  assert.deepEqual(certain.fit.rejected, [7]);
  assert.equal(all.fit.corners.length, 7);
  assert.equal(certain.fit.corners.length, 7);
  for (const { fit } of [zero, middle]) {
    assert.ok(fit.corners.length >= 4);
    assert.equal(fit.corners.length + fit.rejected.length, 8);
  }
  assert.ok(zero.reads < all.reads, `${zero.reads} must stop before ${all.reads}`);
  assert.ok(middle.reads <= all.reads);
  assert.equal(certain.reads, all.reads, "confidence one cannot stop by confidence");
});

test("a sample that fixes no homography does not count toward the confidence", () => {
  // Two rows of four. A sample fixes a homography only with two corners of each
  // row. With the wrong corner 7 it then holds 6: the whole first row, 7 and the
  // other sampled corner of the second row. Without 7 it holds the 7 good ones.
  // For confidence 0.6, ln(0.4) / ln(1 - s) rounds up to 2 samples for 7 of 8
  // (s = 1/2) and to 4 for 6 of 8 (s = 3/14).
  const sites: AutoMovieVector2Tuple[] = [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]];
  for (let seed: number = 0; seed < 32; seed++) {
    let sampled: number = 0,
      degenerate: number = 0,
      support: number = 0,
      required: number = Infinity;
    for (let trial: number = 1; trial < budget.maxResectionTrials && sampled < required; trial++) {
      const sample: number[] = sampleRecoveryCameraIndices(8, 4, seed, 0, trial);
      if (sample.filter((index) => index < 4).length !== 2) {
        degenerate++;
        continue;
      }
      sampled++;
      const held: number = sample.includes(7) ? 6 : 7;
      if (held > support) {
        support = held;
        required = held === 7 ? 2 : 4;
      }
    }
    let reads: number = 0;
    const fit = fitRecoveryPhotoBoard(
      viewCorners(sites, () => ++reads),
      0,
      { ...policy, seed, samplingConfidence: 0.6 },
      budget,
    );
    assert.equal(fit.corners.length, support, `seed ${seed}`);
    if (support === 7) assert.deepEqual(fit.rejected, [7]);
    // All corners and their errors, then 4 + 8 reads for a fitted sample, 4 for
    // a refused one, and the refit of the consensus.
    assert.equal(reads, 16 + 12 * sampled + 4 * degenerate + support + 8, `seed ${seed}`);
  }
});
