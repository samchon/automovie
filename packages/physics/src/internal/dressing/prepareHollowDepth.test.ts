import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";

import { test } from "vitest";

import { prepareHollowDepth } from "./prepareHollowDepth";

/** An upright tube of radius 100 mm, its wall drawn in by `depth` at angle 0. */
function tube(depth: number, scale: number = 1): number[] {
  const points: number[] = [];
  for (let level: number = 0; level <= 20; ++level)
    for (let i: number = 0; i < 90; ++i) {
      const angle: number = (2 * Math.PI * i) / 90;
      const radius: number = 0.1 - (i === 0 ? depth : 0);
      points.push(
        scale * radius * AutoMovieGeometryMath.cos(angle),
        scale * 0.02 * level,
        scale * radius * AutoMovieGeometryMath.sin(angle),
      );
    }
  return points;
}

/** An upright face at the angle 0, looking away from the axis. */
function wall(radius: number, scale: number = 1): number[] {
  return [
    radius, 0.2, -0.001,
    radius, 0.21, 0,
    radius, 0.2, 0.001,
  ].map((value: number): number => scale * value);
}

test("a hollow is as deep as the way out to the cloth that bridges it", (): void => {
  // The chord over the drawn-in row lies 0.24 mm inside the circle.
  const chord: number = 0.1 * AutoMovieGeometryMath.cos((2 * Math.PI) / 90);
  assert.ok(Math.abs(prepareHollowDepth(tube(0.02))(wall(0.08)) - (chord - 0.08)) < 1e-9);
});

test("the order of the points does not move the cloth over a hollow", (): void => {
  const points: number[] = tube(0.02);
  const count: number = points.length / 3;
  // Steps of 11 come to each of the 1,890 points once, and 32 of them reach round the whole tube.
  const mixed: number[] = Array.from({ length: count }, (_, i) => 3 * (11 * i % count))
    .flatMap((at) => points.slice(at, at + 3));
  assert.ok(Math.abs(prepareHollowDepth(mixed)(wall(0.08)) - prepareHollowDepth(points)(wall(0.08))) < 1e-9);
});

test("the depth grows with the body", (): void => {
  const whole: number = prepareHollowDepth(tube(0.02))(wall(0.08));
  const small: number = prepareHollowDepth(tube(0.02, 1 / 3))(wall(0.08, 1 / 3));
  assert.ok(Math.abs(small - whole / 3) < 1e-9);
});

test("a bulge, a flat and too few points have no hollow", (): void => {
  const round: (face: readonly number[]) => number = prepareHollowDepth(tube(0));
  assert.equal(round(wall(0.1)), 0);
  const box: number[] = [];
  for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) box.push(x, y, z);
  assert.equal(prepareHollowDepth(box)([1, 0.2, 0.2, 1, 0.8, 0.2, 1, 0.2, 0.8]), 0);
  assert.equal(prepareHollowDepth([0, 0, 0, 1, 0, 0])(wall(0.08)), 0);
});

test("a high point between sampled directions carries cloth past the old support limit", () => {
  for (const count of [1024, 1025, 2050]) for (const scale of [1, 0.1]) {
    const vertices: number[] = [];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1])
      vertices.push(scale * x, scale * y, scale * z);
    vertices.push(0, 1.04 * scale, 0);
    while (vertices.length < 3 * count) vertices.push(0, 0, 0);
    let reads = 0;
    const points = vertices.map((_, i) => i);
    for (const i of points.keys())
      Object.defineProperty(points, i, { get() { ++reads; return vertices[i]!; } });
    const depth = prepareHollowDepth(points);
    // The first corner is directly under the peak and the normal is +Y.
    const face = [0, 0.99, 0, 0, 0.99, 0.01, 0.01, 0.99, 0].map((v) => v * scale);
    assert.ok(Math.abs(depth(face) - 0.05 * scale) < 1e-12);
    assert.equal(depth([...face.slice(0, 3), ...face.slice(0, 6)]), 0);
    assert.equal(reads, 3 * count);
  }
  const flat = prepareHollowDepth([0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1]);
  assert.equal(flat([0, -1, 0, 0, -1, 1, 1, -1, 0]), 0);
});
