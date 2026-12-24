import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findRecoveryScaleExtrema } from "./findRecoveryScaleExtrema";
import type { IRecoveryImageOctave } from "./IRecoveryImageOctave";

describe("findRecoveryScaleExtrema", (): void => {
  test("places a blob between the samples in columns, rows and scale", (): void => {
    for (const layer of [1.2, 2, 2.5, 3.4])
      for (const x of [20, 20.3, 20.5]) {
        const { extrema } = findRecoveryScaleExtrema(blur(41, x, 19.8, sizeAt(layer), sizeAt(layer), 0.5), 0.04 / 3, 10);
        assert.equal(extrema.length, 1, `layer ${layer} at ${x}`);
        // The quadratic is not the true shape. Halfway between two samples it
        // is off by up to a tenth of one.
        assert.ok(Math.abs(extrema[0]!.x - x) < 0.1, `${extrema[0]!.x} for ${x}`);
        assert.ok(Math.abs(extrema[0]!.y - 19.8) < 0.1, `${extrema[0]!.y} for 19.8`);
        assert.ok(Math.abs(extrema[0]!.layer - layer) < 0.1, `${extrema[0]!.layer} for ${layer}`);
      }
  });

  test("measures the contrast from the difference of the two blurs", (): void => {
    const size: number = sizeAt(2);
    const { extrema } = findRecoveryScaleExtrema(blur(41, 20, 20, size, size, -0.5), 0.04 / 3, 10);
    const lower: number = 1.6 * 2 ** (2 / 3),
      upper: number = 1.6 * 2;
    const expected: number = 0.5 * size ** 2 * (1 / (size ** 2 + lower ** 2) - 1 / (size ** 2 + upper ** 2));
    assert.ok(Math.abs(extrema[0]!.contrast - expected) < 1e-3 * expected);
  });

  test("leaves out weak blobs and long ones by the given limits", (): void => {
    const size: number = sizeAt(2);
    const weak: IRecoveryImageOctave = blur(41, 20, 20, size, size, 0.05);
    assert.equal(findRecoveryScaleExtrema(weak, 0.04 / 3, 10).extrema.length, 0);
    assert.equal(findRecoveryScaleExtrema(weak, 0.004, 10).extrema.length, 1);
    const long: IRecoveryImageOctave = blur(61, 30, 30, 1.5, 9, 0.5);
    const strict: ReturnType<typeof findRecoveryScaleExtrema> = findRecoveryScaleExtrema(long, 0.004, 3);
    assert.ok(strict.observed > 0);
    assert.deepEqual(strict.extrema, []);
    assert.equal(findRecoveryScaleExtrema(long, 0.004, 1000).extrema.length, 1);
  });

  test("finds nothing in an even picture", (): void => {
    const layers: Float32Array[] = Array.from({ length: 6 }, (): Float32Array => new Float32Array(81).fill(0.5));
    assert.deepEqual(findRecoveryScaleExtrema({ width: 9, height: 9, spacing: 1, layers }, 0.01, 10), { observed: 0, extrema: [] });
  });

  /** Size of the blob whose strongest answer lies at one layer. */
  function sizeAt(layer: number): number {
    // The difference of the blurs s and q s of a blob b² is largest where
    // s² = b² / q.
    return 1.6 * 2 ** ((layer + 0.5) / 3);
  }

  /** The exact octave of one Gaussian blob with a size along each axis. */
  function blur(side: number, x: number, y: number, across: number, down: number, height: number): IRecoveryImageOctave {
    return {
      width: side,
      height: side,
      spacing: 1,
      layers: Array.from({ length: 6 }, (_: unknown, k: number): Float32Array => {
        const added: number = (1.6 * 2 ** (k / 3)) ** 2;
        const a: number = across ** 2 + added,
          b: number = down ** 2 + added;
        return Float32Array.from({ length: side * side }, (_value: unknown, at: number): number =>
          ((height * across * down) / Math.sqrt(a * b)) *
          Math.exp(-(((at % side) - x) ** 2) / (2 * a) - (Math.floor(at / side) - y) ** 2 / (2 * b)));
      }),
    };
  }
});
