import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseRun } from "./ILooseRun";
import { keepLeans } from "./keepLeans";

/** A triangle that lies on the floor, seen at one of its places. */
function lean(shares: readonly number[], places: Float64Array): ILooseRun.ILean {
  const at: number[] = [0, 1, 2].map((axis) => axis === 1 ? 0 : shares.reduce((sum, share, k) => sum + share * places[3 * k + axis]!, 0));
  return { pair: 7, at, points: [0, 1, 2], shares, up: [0, 1, 0], need: 0 };
}

test("a triangle on a floor keeps up to four places until it goes away", (): void => {
  const lying: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 0, 1);
  const kept: Map<number, readonly ILooseRun.ILean[]> = new Map();
  const corners: ILooseRun.ILean[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5]].map((shares) => lean(shares, lying));
  const counts: number[] = corners.map((one) => keepLeans(kept, [one], lying, 0.1).length);
  assert.deepEqual(counts, [1, 2, 3, 4, 4]);
  // The nearest of this look is always there, and once.
  const all = keepLeans(kept, [corners[4]!], lying, 0.1);
  assert.equal(all.filter((one) => one === corners[4]).length, 1);
  // Its first corner is lifted, and nothing is read as near.
  const lifted: Float64Array = Float64Array.from(lying, (value, k) => k === 1 ? 0.2 : value);
  assert.ok(keepLeans(kept, [], lifted, 0.1).every(({ shares }) => shares[0]! <= 0.5));
  // It slides along the floor farther than a look tells of.
  assert.equal(keepLeans(kept, [], Float64Array.from(lying, (value, k) => k % 3 === 0 ? value + 0.2 : value), 0.1).length, 0);
  assert.equal(kept.size, 0);
});
