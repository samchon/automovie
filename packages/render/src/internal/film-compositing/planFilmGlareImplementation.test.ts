import { AutoMovieGeometryFilmGlareKernels } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRenderFilmGlareKernel } from "../../scene/lighting/IAutoMovieRenderFilmGlareKernel";
import { planFilmGlareImplementation } from "./planFilmGlareImplementation";

const KERNELS = AutoMovieGeometryFilmGlareKernels;

test("normalizes symmetric taps and keeps the footprint bounded for taller frames", () => {
  const standard = planFilmGlareImplementation(720, KERNELS);
  const tall = planFilmGlareImplementation(2160, KERNELS);
  assert.equal(standard.length, 3);
  assert.equal(tall.length, 3);
  assert.ok((tall[2]?.level ?? Number.NaN) > (standard[2]?.level ?? Number.NaN));
  for (const { weights } of [...standard, ...tall]) {
    const sum = (weights[0] ?? Number.NaN) + 2 * weights.slice(1).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) <= 1e-12);
    assert.ok(weights.length <= 13);
  }
  assert.notStrictEqual(standard[0]?.weights, planFilmGlareImplementation(720, KERNELS)[0]?.weights);
});

test("preserves a centered pixel's energy and its expected glare spread", () => {
  const kernels = planFilmGlareImplementation(720, KERNELS);
  let center = 0;
  let energy = 0;
  for (const kernel of kernels) {
    const horizontal = readAxisImpulse(kernel, 1280, 640);
    const vertical = readAxisImpulse(kernel, 720, 360);
    center += kernel.weight * horizontal.at * vertical.at;
    energy += kernel.weight * horizontal.sum * vertical.sum;
  }

  const continuousCenter =
    0.6 / (2 * Math.PI * 1.44 ** 2) +
    0.3 / (2 * Math.PI * 7.2 ** 2) +
    0.1 / (2 * Math.PI * 36 ** 2);
  assert.ok(Math.abs(center - continuousCenter) <= 0.05 * continuousCenter);
  assert.ok(Math.abs(900 + 100 * center - 904.7) <= 5);
  assert.ok(Math.abs(900 + 100 * energy - 1000) <= 5);
});

test("refuses a frame with zero or negative height", () => {
  for (const height of [0, -1])
    assert.throws(
      () => planFilmGlareImplementation(height, KERNELS),
      /needs a positive whole frame height/,
    );
});

/** Read one separable axis after averaging the impulse into its pyramid cell. */
function readAxisImpulse(
  kernel: IAutoMovieRenderFilmGlareKernel,
  pixels: number,
  center: number,
): { at: number; sum: number } {
  const scale = 2 ** kernel.level;
  const impulse = Math.floor(center / scale);
  const lastCell = Math.ceil(pixels / scale) - 1;
  const tap = (cell: number): number =>
    (kernel.weights[Math.abs(cell - impulse)] ?? 0) / scale;
  let at = 0;
  let sum = 0;
  for (let pixel = 0; pixel < pixels; pixel++) {
    const position = (pixel + 0.5) / scale - 0.5;
    const first = Math.max(0, Math.floor(position));
    const second = Math.min(lastCell, first + 1);
    const blend = Math.min(1, Math.max(0, position - first));
    const value = (1 - blend) * tap(first) + blend * tap(second);
    if (pixel === center) at = value;
    sum += value;
  }
  return { at, sum };
}
