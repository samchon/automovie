import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseRun } from "./ILooseRun";
import { keepLeans } from "./keepLeans";

/** A place of a triangle on the floor. */
function lean(shares: readonly number[], gap: number = 0): ILooseRun.ILean {
  return { pair: 7, points: [0, 1, 2], shares, up: [0, 1, 0], need: 0, gap, friction: 0 };
}

test("a triangle on a floor keeps up to four places while they are told", (): void => {
  const kept: Map<number, readonly ILooseRun.ILean[]> = new Map();
  const others = (): readonly ILooseRun.ILean[] => kept.get(7) ?? [];
  const corners: ILooseRun.ILean[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0], [0, 0.5, 0.5]].map((shares) => lean(shares));
  assert.deepEqual(corners.map((one) => keepLeans(kept, [one, ...others()]).length), [1, 2, 3, 4, 4]);
  // The nearest of this look is always there, and once.
  const all = keepLeans(kept, [corners[4]!, ...others()]);
  assert.equal(all.filter((one) => one === corners[4]).length, 1);
  // One that is found again a little beside its place goes on with its push and its pull, and any other has none.
  corners[4]!.push = 2;
  corners[4]!.pull = Float64Array.of(0, 0, 3);
  const again: ILooseRun.ILean = lean([0, 0.495, 0.505]);
  keepLeans(kept, [again, ...others()]);
  assert.equal(again.push, 2);
  assert.deepEqual(again.pull, Float64Array.of(0, 0, 3));
  assert.equal(others().filter(({ push }) => push !== undefined).length, 1);
  // Of more than four those stay that lie nearest.
  const far: readonly ILooseRun.ILean[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0.5, 0.5, 0]].map((shares, k) => lean(shares, 0.001 * (4 - k)));
  assert.deepEqual(keepLeans(kept, [again, ...far]).map(({ gap }) => gap), [0, 0.001, 0.002, 0.003]);
  // One that is not told any more is gone.
  assert.equal(keepLeans(kept, [again]).length, 1);
  assert.equal(keepLeans(kept, []).length, 0);
  assert.equal(kept.size, 0);
});
