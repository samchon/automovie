import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareRecoveryChartWindows } from "./prepareRecoveryChartWindows";

type Window = readonly [number, number, number, number];

test("reports open overlaps in source order and resolves closed seams to the first rectangle", (): void => {
  const grid: Window[] = Array.from({ length: 64 }, (_, i): Window => {
    const x = 7 - (i % 8), y = Math.floor(i / 8);
    return [x / 8, (x + 1) / 8, y / 8, (y + 1) / 8];
  });
  let reads = 0;
  const windows = prepareRecoveryChartWindows(new Proxy(grid, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) reads++;
      return Reflect.get(target, key, receiver);
    },
  }));
  const start = reads;
  assert.deepEqual(windows.overlap(0, 1 / 8, 0, 1 / 8), [7]);
  assert.ok(reads - start <= 8);
  assert.equal(windows.containing(1 / 8, 1 / 8, 1 / 8, 1 / 8), 6);
  assert.equal(windows.containing(0, 1 / 8, 0, 1 / 8), 7);
  assert.equal(windows.containing(0, 1 / 4, 0, 1 / 4), -1);
  for (const region of [
    [0, 1, 0, 1], [0.5 - Number.EPSILON, 0.5, 0, 1], [0.15, 0.91, 0.3, 0.8],
  ] as const) {
    const [a, b, c, d] = region;
    const expected = grid.flatMap(([u, v, s, t], i) => b > u && a < v && d > s && c < t ? [i] : []);
    assert.deepEqual(windows.overlap(a, b, c, d), expected);
  }
});
