import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISweptBoundedItem } from "./ISweptBoundedItem";
import { sweepBipartiteBoundedPairs } from "./sweepBipartiteBoundedPairs";
import { sweepBoundedPairs } from "./sweepBoundedPairs";

function item(
  key: string,
  min: readonly [number, number, number],
  max: readonly [number, number, number],
  margin: number,
): ISweptBoundedItem {
  return {
    key,
    bounds: {
      min: { x: min[0], y: min[1], z: min[2] },
      max: { x: max[0], y: max[1], z: max[2] },
    },
    margin,
  };
}

test("sweepBoundedPairs prunes disjoint rows on all three axes and preserves asymmetric margins", () => {
  for (const axis of [0, 1, 2] as const) {
    const row: ISweptBoundedItem[] = Array.from({ length: 100 }, (_: unknown, i: number): ISweptBoundedItem => {
      const min: [number, number, number] = [0, 0, 0];
      const max: [number, number, number] = [0.5, 0.5, 0.5];
      min[axis] = i * 2;
      max[axis] = i * 2 + 0.5;
      return item(`n/${i}`, min, max, 1e-5);
    });
    let checks: number = 0;
    const candidates: string[] = [];
    sweepBoundedPairs(row, (a, b, separated): boolean => {
      ++checks;
      if (!separated) candidates.push(`${a.key}:${b.key}`);
      return true;
    });
    assert.equal(checks, 99);
    assert.deepEqual(candidates, []);
  }

  // Asymmetric margin: tiny item [0, 1] (margin 1e-6) next to huge item [1.05, 1000] (margin 0.5).
  const small: ISweptBoundedItem = item("small", [0, 0, 0], [1, 1, 1], 1e-6);
  const huge: ISweptBoundedItem = item("huge", [1.05, 0, 0], [1000, 1, 1], 0.5);
  const seen: string[] = [];
  sweepBoundedPairs([small, huge], (a, b, separated): boolean => {
    if (!separated) seen.push([a.key, b.key].sort().join(":"));
    return true;
  });
  assert.deepEqual(seen, ["huge:small"]);
});

test("sweepBipartiteBoundedPairs visits every overlapping cross-pair once without duplicates", () => {
  const left: ISweptBoundedItem[] = Array.from({ length: 30 }, (_: unknown, i: number): ISweptBoundedItem =>
    item(`l/${i}`, [i * 2, 0, 0], [i * 2 + 0.6, 1, 1], 0.05),
  );
  const right: ISweptBoundedItem[] = Array.from({ length: 30 }, (_: unknown, i: number): ISweptBoundedItem =>
    item(`r/${i}`, [i * 2 + 0.5, 0, 0], [i * 2 + 1.1, 1, 1], 0.05),
  );
  let checks: number = 0;
  const pairs: string[] = [];
  sweepBipartiteBoundedPairs(left, right, (a, b, separated): boolean => {
    ++checks;
    if (!separated) pairs.push(`${a.key}:${b.key}`);
    return true;
  });
  assert.equal(pairs.length, 30);
  assert.equal(new Set(pairs).size, 30);
  assert.ok(checks < 150, `expected O(M+N) bipartite checks, got ${checks}`);
});
