import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieRecoveryCameraGeometry } from "../../index";
import { requiredRecoveryCameraTrials } from "./requiredRecoveryCameraTrials";

describe("requiredRecoveryCameraTrials", (): void => {
  test("counts the draws needed for a unique all-inlier sample", (): void => {
    // One of the six two-element subsets succeeds. Three trials are below
    // half confidence, while four trials have failure probability (5/6)^4.
    assert.equal(requiredRecoveryCameraTrials(4, 2, 2, 0.5), 4);
    assert.equal(requiredRecoveryCameraTrials(4, 4, 2, 0.99), 1);
    assert.equal(requiredRecoveryCameraTrials(4, 1, 2, 0.5), Infinity);
  });

  test("bounds sampling from the finite population", (): void => {
    // Of 45 pairs, 10 succeed. The failure probability (7/9)^n first
    // drops below 1% at 19 draws: 100 × 7^18 > 9^18 and 100 × 7^19 < 9^19.
    assert.equal(requiredRecoveryCameraTrials(10, 5, 2, 0.99), 19);
    assert.equal(requiredRecoveryCameraTrials(8, 8, 3, 0.99), 1);
    assert.equal(requiredRecoveryCameraTrials(10, 1, 2, 0.99), Infinity);
  });

  test("follows the count to the ends of confidence and refuses impossible support", (): void => {
    assert.equal(requiredRecoveryCameraTrials(4, 2, 2, 0), 1);
    assert.equal(requiredRecoveryCameraTrials(4, 2, 2, 1), Infinity);
    assert.equal(requiredRecoveryCameraTrials(4, 5, 2, 0.5), Infinity);
    assert.equal(requiredRecoveryCameraTrials(4, 2, 0, 0.5), Infinity);
    assert.equal(requiredRecoveryCameraTrials(4, 2, 2, -0.1), Infinity);
    assert.equal(requiredRecoveryCameraTrials(Number.NaN, 2, 2, 0.5), Infinity);
    assert.equal(requiredRecoveryCameraTrials(4, Number.NaN, 2, 0.5), Infinity);
    assert.equal(requiredRecoveryCameraTrials(4, 2, Number.NaN, 0.5), Infinity);
    assert.equal(requiredRecoveryCameraTrials(4, 2, 2, Number.NaN), Infinity);
  });

  test("exposes the same confidence boundaries through the public geometry entry", (): void => {
    for (const [population, inliers, sampleSize, confidence, expected] of [
      [4, 2, 2, 0, 1],
      [4, 4, 2, 1, Infinity],
      [4, 2, 2, 1, Infinity],
      [10, 5, 2, 0.99, 19],
      [4, 2, 2, -0.1, Infinity],
    ] as const)
      assert.equal(
        AutoMovieRecoveryCameraGeometry.requiredCameraTrials(population, inliers, sampleSize, confidence),
        expected,
      );
  });
});
