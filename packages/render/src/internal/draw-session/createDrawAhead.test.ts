import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IDrawAhead } from "./IDrawAhead";
import { createDrawAhead } from "./createDrawAhead";

/** Write pictures whose time follows from the draws ahead, and return the numbers passed through. */
function run(pictureBytes: number, budget: number, cost: (depth: number) => number): number[] {
  let now: number = 0;
  const ahead: IDrawAhead = createDrawAhead(pictureBytes, budget, (): number => now);
  const depths: number[] = [ahead.depth];
  for (let picture: number = 0; picture < 1_000; ++picture) {
    now += cost(ahead.depth);
    ahead.finished();
    if (ahead.depth !== depths.at(-1)) depths.push(ahead.depth);
  }
  return depths;
}

describe("createDrawAhead", (): void => {
  test("asks for more while it saves time and takes back the one that does not", (): void => {
    assert.deepEqual(run(1, 100, (depth: number): number => 60 / Math.min(depth, 4)), [2, 3, 4, 5, 4]);
    assert.deepEqual(run(1, 100, (): number => 10), [2, 3, 2]);
    assert.deepEqual(run(1, 100, (depth: number): number => 100 - depth), [2, 3, 2]);
  });

  test("stays within the memory, and keeps one picture that alone is larger", (): void => {
    const faster = (depth: number): number => 60 / depth;
    assert.deepEqual(run(10, 45, faster), [2, 3, 4]);
    assert.deepEqual(run(10, 29, faster), [2]);
    assert.deepEqual(run(10, 19, faster), [1]);
    assert.deepEqual(run(10, 3, faster), [1]);
  });
});
