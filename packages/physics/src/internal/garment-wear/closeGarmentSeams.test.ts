import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { closeGarmentSeams } from "./closeGarmentSeams";

/** Join single vertices at `X = 0, 1, 10, 100` by one stitch each. */
function join(count: number, ...pairs: readonly (readonly [number, number])[]): number {
  const positions: number[] = [0, 1, 10, 100].slice(0, count).flatMap((x) => [x, -x, 2 * x]);
  const joined: Float64Array = closeGarmentSeams({
    seams: pairs.map(([a, b], i) => ({ id: `${i}`, a: [a], b: [b], notches: [] })),
    particles: new Array<number>(count).fill(0),
    masses: [1],
  }, positions);
  assert.equal(joined.length, 3);
  assert.deepEqual([joined[1], joined[2]], [-joined[0]!, 2 * joined[0]!]);
  return joined[0]!;
}

describe("closeGarmentSeams", () => {
  it("joins two pieces midway", () => {
    assert.equal(join(2, [0, 1]), 0.5);
  });

  it("gives the third piece of a corner as much weight as the two before it", () => {
    // `_stitch_one_existent_glob_vert`: ((0 + 1) / 2 + 10) / 2, from either side.
    assert.equal(join(3, [0, 1], [1, 2]), 5.25);
    assert.equal(join(3, [0, 1], [2, 0]), 5.25);
    // Another order of the same corner weighs its last piece instead.
    assert.equal(join(3, [1, 2], [0, 1]), 2.75);
  });

  it("joins two joined pairs midway and leaves a closed corner in place", () => {
    // `_stitch_two_diff_existent_glob_verts`: ((0 + 1) / 2 + (10 + 100) / 2) / 2.
    assert.equal(join(4, [0, 1], [2, 3], [1, 2]), 27.75);
    assert.equal(join(4, [0, 1], [2, 3], [1, 2], [3, 0]), 27.75);
    // A chain of single pieces halves the weight of each earlier one.
    assert.equal(join(4, [0, 1], [1, 2], [2, 3]), 52.625);
  });
});
