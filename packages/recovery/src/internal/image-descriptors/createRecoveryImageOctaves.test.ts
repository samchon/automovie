import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createRecoveryImageOctaves } from "./createRecoveryImageOctaves";
import type { IRecoveryImageOctave } from "./IRecoveryImageOctave";

describe("createRecoveryImageOctaves", (): void => {
  test("adds the stated blur to a Gaussian blob, and keeps its place in every octave", (): void => {
    // A blob of variance s² under a further blur of variance t has the height
    // s² / (s² + t). The picture's own blur of half a pixel is part of s².
    const size: number = 129,
      centre: number = 64,
      variance: number = 36;
    const grey: Float64Array = Float64Array.from(
      { length: size * size },
      (_: unknown, at: number): number =>
        Math.exp(-(((at % size) - centre) ** 2 + (Math.floor(at / size) - centre) ** 2) / (2 * variance)),
    );
    const octaves: IRecoveryImageOctave[] = [...createRecoveryImageOctaves(grey, size, size)];
    assert.deepEqual(octaves.map(({ width, height, spacing }): number[] => [width, height, spacing]), [
      [257, 257, 0.5], [129, 129, 1], [65, 65, 2], [33, 33, 4], [17, 17, 8], [9, 9, 16],
    ]);
    for (const { width, spacing, layers } of octaves.slice(0, 3))
      layers.forEach((layer: Float32Array, k: number): void => {
        const blur: number = (1.6 * 2 ** (k / 3) * spacing) ** 2 - 0.25;
        const middle: number = centre / spacing;
        const height: number = layer[middle * width + middle]!;
        assert.equal(Math.max(...layer), height);
        // Linear interpolation between pixels adds up to a quarter of a pixel
        // squared to the variance.
        assert.ok(height <= variance / (variance + blur) + 1e-3 && height >= variance / (variance + 0.25 + blur) - 1e-3, `layer ${k} at ${spacing}`);
      });
  });

  test("gives no octave for a picture too small to have one, and one for the least that has", (): void => {
    assert.deepEqual([...createRecoveryImageOctaves(new Float64Array(1), 1, 1)], []);
    assert.deepEqual([...createRecoveryImageOctaves(new Float64Array(300), 100, 3)], []);
    assert.equal([...createRecoveryImageOctaves(new Float64Array(400), 100, 4)].length, 1);
  });
});
