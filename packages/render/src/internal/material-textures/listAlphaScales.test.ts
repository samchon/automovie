import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICoverageMipmap } from "./ICoverageMipmap";
import { listAlphaScales } from "./listAlphaScales";
import { measureAlphaCoverage } from "./measureAlphaCoverage";

function image(width: number, alphas: readonly number[]): ICoverageMipmap {
  return { data: Uint8Array.from(alphas.flatMap((alpha) => [0, 0, 0, alpha])), width, height: alphas.length / width };
}

test("each sample passes the cutoff from its own scale on", (): void => {
  // The weights are 225, 15, 15 and 1 parts of 256.
  const first = (alphas: readonly number[], cutoff: number): number => listAlphaScales(image(2, alphas), cutoff)[0]!;
  assert.ok(Math.abs(first([51, 51, 51, 51], 0.5) - 2.5) < 1e-12);
  // The three opaque alphas are cut at one and give 31 parts, so the fourth has to give 97 of its 225.
  assert.ok(Math.abs(first([51, 255, 255, 255], 0.5) - (5 * 97) / 225) < 1e-12);
  // Beside a clear texel, the others give 31 parts at most.
  assert.equal(first([0, 255, 255, 255], 0.5), Infinity);
  assert.equal(first([0, 0, 0, 0], 0.5), Infinity);
  assert.equal(listAlphaScales(image(1, [255, 255]), 0.5).length, 0);

  // The share below a scale is the coverage at it, for every scale of a mixed image.
  const mixed: ICoverageMipmap = image(16, Array.from({ length: 256 }, (_, i) => (i * i * 37) % 256));
  const scales: Float64Array = listAlphaScales(mixed, 0.4);
  for (let i: number = 1; i <= 40; ++i)
    assert.equal(scales.filter((one) => one < i / 10).length / scales.length, measureAlphaCoverage(mixed, 0.4, i / 10), `${i / 10}`);
});
