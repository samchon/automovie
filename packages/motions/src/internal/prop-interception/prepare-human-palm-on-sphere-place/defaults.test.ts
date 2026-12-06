import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { defaults } from "./defaults";

const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;

test("turns along the forward direction square to the contact, then across it", () => {
  const { first, second } = defaults({ x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 1 });
  assert.deepEqual(second, { x: 0, y: 1, z: 0 });
  assert.ok(Math.abs(first.x + 1) < 1e-12 && Math.abs(first.y) < 1e-12 && Math.abs(first.z) < 1e-12);
});

test("returns two unit turns square to the contact and to each other", () => {
  const outward: IAutoMovieVector3 = { x: 0.6, y: 0, z: 0.8 };
  const { first, second } = defaults(outward, { x: 0.2, y: 0.9, z: -0.4 });
  for (const [a, b, expected] of [
    [first, first, 1],
    [second, second, 1],
    [first, second, 0],
    [first, outward, 0],
    [second, outward, 0],
  ] as const)
    assert.ok(Math.abs(dot(a, b) - expected) < 1e-12);
});
