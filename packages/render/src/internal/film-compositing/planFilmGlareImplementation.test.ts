import { AutoMovieGeometryMath } from "@automovie/geometry";
import { ulps } from "@automovie/config";
import type { IAutoMovieFilmOptics } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRenderFilmGlareKernel } from "../../scene/lighting/IAutoMovieRenderFilmGlareKernel";
import { planFilmGlareImplementation } from "./planFilmGlareImplementation";

const KERNELS: IAutoMovieFilmOptics.IGlareKernel[] = [
  { deviation: 0.002, weight: 0.6 },
  { deviation: 0.01, weight: 0.3 },
  { deviation: 0.05, weight: 0.1 },
];

test("normalizes symmetric taps and keeps the footprint bounded for taller frames", () => {
  const standard = planFilmGlareImplementation(720, KERNELS);
  const tall = planFilmGlareImplementation(2160, KERNELS);
  assert.equal(standard.length, 3);
  assert.equal(tall.length, 3);
  assert.ok(tall[2]!.level > standard[2]!.level);
  for (const { blurs } of [...standard, ...tall]) {
    assert.deepEqual(blurs.map(({ x, y }) => [x, y]), [[1, 0], [0, 1]]);
    assert.deepEqual(blurs[0]!.weights, blurs[1]!.weights);
    for (const { weights } of blurs) {
      const sum = weights[0]! + 2 * weights.slice(1).reduce((a, b) => a + b, 0);
      assert.ok(Math.abs(sum - 1) <= ulps(1, 32));
      assert.ok(weights.length <= 13);
    }
  }
});

test("draws a streak out along its turn by few taps, and keeps both of its deviations", () => {
  const height = 1080;
  const turn = 30;
  const [streak] = planFilmGlareImplementation(height, [
    { deviation: 0.002, weight: 1, streak: { deviation: 0.1, turn } },
  ]);
  assert.equal(streak!.level, 0);
  const along = [(Math.sqrt(3) / 2), 0.5] as const;
  let [length, width] = [0, 0];
  for (const { x, y, weights } of streak!.blurs) {
    assert.ok(weights.length <= 13);
    // A pass is one line: it adds the variance of its taps along its own step.
    const variance = weights.reduce((sum, weight, k) => sum + 2 * weight * k * k, 0);
    const parallel: number = x * along[0] + y * along[1];
    const across: number = y * along[0] - x * along[1];
    length += variance * (parallel * parallel);
    width += variance * (across * across);
  }
  // Taps end at three deviations, where a Gaussian has lost 3 % of its variance.
  assert.ok(Math.abs(Math.sqrt(length) - 108) <= 0.02 * 108);
  assert.ok(Math.abs(Math.sqrt(width) - 2.16) <= 0.02 * 2.16);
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
    0.6 / (2 * Math.PI * (1.44 * 1.44)) +
    0.3 / (2 * Math.PI * (7.2 * 7.2)) +
    0.1 / (2 * Math.PI * (36 * 36));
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
  const scale = AutoMovieGeometryMath.pow(2, kernel.level);
  const impulse = Math.floor(center / scale);
  const lastCell = Math.ceil(pixels / scale) - 1;
  // Both blurs of a round kernel take the same taps.
  const tap = (cell: number): number =>
    (kernel.blurs[0]!.weights[Math.abs(cell - impulse)] ?? 0) / scale;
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
