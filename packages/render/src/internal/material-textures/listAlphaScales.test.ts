import assert from "node:assert/strict";
import { test } from "vitest";

import type { ICoverageMipmap } from "./ICoverageMipmap";
import { chooseAlphaCoverageScale } from "./chooseAlphaCoverageScale";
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

test("chooses the exact ten-bisection alpha coverage scale in a single pass over samples", (): void => {
  const mixed: ICoverageMipmap = image(16, Array.from({ length: 256 }, (_, i) => (i * i * 37) % 256));
  const raw: Float64Array = listAlphaScales(mixed, 0.4);
  function reference(passes: Float64Array, target: number): number {
    let least: number = 0;
    let most: number = 4;
    let scale: number = 1;
    for (let step: number = 0; step < 10; ++step) {
      let count: number = 0;
      for (let at: number = 0; at < passes.length; ++at)
        if (passes[at]! < scale) ++count;
      const coverage: number = passes.length ? count / passes.length : 0;
      if (coverage < target) least = scale;
      else if (coverage > target) most = scale;
      else break;
      scale = (least + most) / 2;
    }
    return scale;
  }
  for (const target of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
    let reads: number = 0;
    const tracked: ArrayLike<number> = new Proxy(raw, {
      get(array, prop): unknown {
        if (typeof prop === "string" && /^\d+$/u.test(prop)) ++reads;
        return Reflect.get(array, prop, array);
      },
    });
    assert.equal(chooseAlphaCoverageScale(tracked, target), reference(raw, target));
    assert.equal(reads, raw.length);
  }
});
