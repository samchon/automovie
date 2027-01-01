import type { AutoMovieVector2Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requiredRecoveryCameraTrials } from "../image-calibration/requiredRecoveryCameraTrials";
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

test("retains the circular board control across inclusive confidence endpoints", () => {
  const sites: AutoMovieVector2Tuple[] = [[5, 0], [4, 3], [3, 4], [0, 5], [-3, 4], [-4, 3], [-5, 0], [0, -5]];
  function run(confidence?: number) {
    let reads = 0;
    const fit = fitRecoveryPhotoBoard(viewCorners(sites, () => ++reads), 0,
      confidence === undefined ? policy : { ...policy, samplingConfidence: confidence }, budget);
    return { fit, reads };
  }
  const all = run(), zero = run(0), middle = run(0.75), certain = run(1);
  for (const { fit } of [all, certain]) {
    assert.deepEqual(fit.rejected, [7]);
    assert.equal(fit.corners.length, 7);
  }
  for (const { fit } of [zero, middle]) {
    assert.ok(fit.corners.length >= 4);
    assert.equal(fit.corners.length + fit.rejected.length, 8);
  }
  assert.ok(zero.reads < all.reads);
  assert.ok(middle.reads <= all.reads);
  assert.equal(certain.reads, all.reads);
});

test("a complete-data trial cannot claim random sampling confidence on partial support", () => {
  const corners: IRecoveryPhotoCorner[] = [];
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const x = Math.cos(angle), y = Math.sin(angle);
    corners.push({ site: [x, y], pixel: [600 + 100 * x, 500 + 100 * y] });
  }
  corners.push({ site: [0, 0], pixel: [604, 500] });
  const fit = fitRecoveryPhotoBoard(corners, 0, { ...policy, samplingConfidence: 0.75 },
    { ...budget, maxObservations: 25, maxResectionTrials: 1 });
  assert.deepEqual(fit.rejected, [24]);
  // Of C(25,4) draws, 21/25 exclude the single bad corner.
  assert.deepEqual(fit.exhausted, { draws: 0, usable: 0, required: 1 });
});

test("four good corners and a usable four-corner model are different sampling events", () => {
  let draws = 0, good = 0, usable = 0, goodUsable = 0;
  // Five sites on one line and three in general position. Only site 7 is wrong.
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++)
    for (let c = b + 1; c < 8; c++) for (let d = c + 1; d < 8; d++) {
      ++draws;
      if (d < 7) ++good;
      if (c < 5) continue;
      ++usable;
      if (d < 7) ++goodUsable;
    }
  assert.deepEqual([draws, good, usable, goodUsable], [70, 35, 35, 10]);
  assert.equal(requiredRecoveryCameraTrials(8, 7, 4, 0.75), 2);
  assert.equal(requiredRecoveryCameraTrials(8, 7, 4, 0.75 + Number.EPSILON), 3);
  assert.equal(1 - (1 - good / draws) * (1 - good / draws), 0.75);
  assert.ok(1 - (1 - goodUsable / usable) * (1 - goodUsable / usable) < 0.75);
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
  const sites: AutoMovieVector2Tuple[] = [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]];
  const offsetPx: number = 50;
  // Find a seed whose first two random draws are nondegenerate all-inlier samples.
  let seed: number = 0;
  for (; seed < 512; seed++) {
    const valid = (sample: number[]): boolean => !sample.includes(7) && sample.filter((index) => index < 4).length === 2;
    if (valid(sampleRecoveryCameraIndices(8, 4, seed, 0, 1)) &&
      valid(sampleRecoveryCameraIndices(8, 4, seed, 0, 2))) break;
  }
  assert.ok(seed < 512);
  function cornersFor(read: () => void): IRecoveryPhotoCorner[] {
    return sites.map((site, at) => {
      const pixel: AutoMovieVector2Tuple = [640 + 100 * site[0] + (at === 7 ? offsetPx : 0), 640 + 100 * site[1]];
      return {
        get site() {
          read();
          return site;
        },
        pixel,
      };
    });
  }
  function run(confidence?: number, maxTrials: number = budget.maxResectionTrials): { fit: ReturnType<typeof fitRecoveryPhotoBoard>; reads: number } {
    let reads = 0;
    const corners = cornersFor(() => ++reads);
    const fit = fitRecoveryPhotoBoard(
      corners, 0,
      { ...policy, seed, ...(confidence === undefined ? {} : { samplingConfidence: confidence }) },
      { ...budget, maxResectionTrials: maxTrials },
    );
    return { fit, reads };
  }
  const all = run();
  const zero = run(0);
  const middle = run(0.75);
  const certain = run(1);
  for (const { fit } of [all, zero, middle, certain]) {
    assert.deepEqual(fit.rejected, [7]);
    assert.deepEqual(fit.corners.map(({ site }) => site), sites.slice(0, 7));
  }
  // Confidence 0 needs one successful random draw; 0.75 needs two; 1 never stops by confidence.
  assert.equal(zero.reads, 16 + 12 + 7 + 8);
  assert.equal(middle.reads, 16 + 24 + 7 + 8);
  assert.equal(zero.fit.exhausted, undefined);
  assert.equal(middle.fit.exhausted, undefined);
  assert.equal(certain.fit.exhausted?.draws, budget.maxResectionTrials - 1);
  assert.equal(certain.fit.exhausted?.required, Infinity);
  assert.equal(certain.reads, all.reads);
  assert.ok(zero.reads < middle.reads && middle.reads < all.reads);
  // Accepted members satisfy the support gate under the fitted homography.
  for (const corner of middle.fit.corners) {
    const h = middle.fit.homography;
    const w = h[6]! * corner.site[0] + h[7]! * corner.site[1] + h[8]!;
    const x = (h[0]! * corner.site[0] + h[1]! * corner.site[1] + h[2]!) / w;
    const y = (h[3]! * corner.site[0] + h[4]! * corner.site[1] + h[5]!) / w;
    assert.ok(Math.hypot(x - corner.pixel[0], y - corner.pixel[1]) <= policy.supportPx);
  }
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
