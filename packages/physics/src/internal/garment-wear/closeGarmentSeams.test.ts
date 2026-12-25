import assert from "node:assert/strict";
import { test } from "vitest";

import { closeGarmentSeams } from "./closeGarmentSeams";

/** Join the first corners of triangles that stand at stated places along `X` and have stated areas. */
function join(places: readonly number[], areas: readonly number[]): number {
  const joined: Float64Array = closeGarmentSeams({
    flat: areas.flatMap((area) => [{ x: 0, y: 0 }, { x: 2 * area, y: 0 }, { x: 0, y: 1 }]),
    indices: places.flatMap((_, k) => [3 * k, 3 * k + 1, 3 * k + 2]),
    particles: places.flatMap((_, k) => [0, 2 * k + 1, 2 * k + 2]),
    masses: new Array<number>(2 * places.length + 1).fill(1),
  }, places.flatMap((x) => [x, -x, 2 * x, 0, 0, 0, 0, 0, 0]));
  assert.ok(Math.abs(joined[1]! + joined[0]!) < 1e-12 && Math.abs(joined[2]! - 2 * joined[0]!) < 1e-12);
  return joined[0]!;
}

test("two equal pieces meet midway", (): void => {
  assert.equal(join([0, 1], [1, 1]), 0.5);
});

test("a corner of several pieces closes at their centre of mass", (): void => {
  assert.ok(Math.abs(join([0, 1, 10], [1, 1, 1]) - 11 / 3) < 1e-12);
  assert.ok(Math.abs(join([10, 0, 1], [1, 1, 1]) - 11 / 3) < 1e-12);
  assert.ok(Math.abs(join([0, 1, 10], [1, 2, 1]) - 3) < 1e-12);
});
