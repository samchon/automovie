import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGarmentWall } from "./IGarmentWall";
import { prepareGarmentPatches } from "./prepareGarmentPatches";

// A 0.2 m edge has its own patch at each end. The two stops oppose its contraction.
const stops: IGarmentWall = {
  planes: Float64Array.of(-1, 0, 0, 0, 1, 0, 0, 0.25),
  on: Uint8Array.of(1, 1),
  gaps: Float64Array.of(0, 0),
};
function open() {
  return prepareGarmentPatches({
    count: 2, sides: Uint32Array.of(0, 1), lengths: Float64Array.of(0.2),
    held: [], hold: () => undefined, grip: 0,
  });
}

test("interleaved patches retain the stops of their own pose", (): void => {
  const start = Float64Array.of(0, 0, 0, 0.25, 0, 0);
  const shared = open();
  const free = shared(), blocked = shared();
  const alone = open()();
  const turn = (move: typeof free, walls: readonly IGarmentWall[], index: number): Float64Array => {
    const positions = start.slice();
    move(positions, start, walls, () => undefined, index);
    return positions;
  };
  for (let i: number = 0; i < 4; ++i) {
    const expected = turn(alone, [], i);
    assert.ok(expected[3]! - expected[0]! < 0.21);
    assert.deepEqual(turn(free, [], i), expected);
    assert.deepEqual(turn(blocked, [stops], i), start);
  }
});

test("patch turns do not copy the input for each trial and roll back a rejected move", (): void => {
  let copies: number = 0;
  class Places extends Float64Array {
    public override slice(start?: number, end?: number) {
      ++copies;
      return super.slice(start, end);
    }
  }
  const move = open()();
  const start = Float64Array.of(0, 0, 0, 0.25, 0, 0);
  const positions = new Places(start);
  for (let i: number = 0; i < 4; ++i) {
    let steps: number = 0;
    move(positions, start, [], () => {
      if (++steps === 2) positions[3] = 1;
    }, i);
    assert.equal(steps, 2);
    assert.deepEqual([...positions], [...start]);
  }
  assert.equal(copies, 0);
});
