import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieGeometryMath } from "@automovie/geometry";

import { readRigidMotion } from "./readRigidMotion";

const rest: readonly number[] = [0, 0, 0, 1, 0, 0, 0, 2, 0, 0.3, 0.4, 0.5];

test("a turn and a shift are read from three points and carry every other point", () => {
  const [cos, sin] = [AutoMovieGeometryMath.cos(0.7), AutoMovieGeometryMath.sin(0.7)];
  const move = (points: readonly number[]): number[] => Array.from({ length: points.length / 3 }, (_, i) => {
    const [x, y, z] = points.slice(3 * i, 3 * i + 3) as [number, number, number];
    return [cos * x - sin * y + 3, sin * x + cos * y - 1, z + 2];
  }).flat();
  const motion = readRigidMotion(rest, move(rest));
  assert.ok(motion);
  const points = [0.7, -0.2, 0.9, 5, 6, 7];
  const out = new Float64Array(6);
  motion(points, out);
  for (const [i, value] of move(points).entries()) assert.ok(Math.abs(out[i]! - value) < 1e-10);
});

test("a quarter turn permutes the coordinates bit for bit", () => {
  const turn = (points: readonly number[]): number[] => points.map((value, i) =>
    i % 3 === 0 ? -points[i + 2]! : i % 3 === 2 ? points[i - 2]! : value);
  const points = [0.1, 0.2, -7.6e-17, 1 / 3, -1.9e-16, 0.7];
  const motion = readRigidMotion(rest, turn(rest));
  assert.ok(motion);
  const out = new Float64Array(6);
  motion(points, out);
  assert.deepEqual([...out], turn(points));
});

test("a bent, a stretched, a mirrored and a flat set of points have no rigid motion", () => {
  assert.equal(readRigidMotion(rest, rest.map((value, i) => i === 11 ? 0.6 : value)), null);
  assert.equal(readRigidMotion(rest, rest.map((value) => 1.01 * value)), null);
  assert.equal(readRigidMotion(rest, rest.map((value, i) => i % 3 === 2 ? -value : value)), null);
  assert.equal(readRigidMotion([0, 0, 0, 1, 0, 0, 2, 0, 0], [0, 0, 0, 0, 1, 0, 0, 2, 0]), null);
});
