import assert from "node:assert/strict";
import { test } from "vitest";

import { joinRecoveryLevels } from "./joinRecoveryLevels";

test("reads the interval list once and selects the first occurrence of each ordered pair", (): void => {
  let reads = 0;
  const levels = Array.from({ length: 32 }, (_, i) => ({
    beforeMm: i, afterMm: i + 1, coordinateMm: i + 0.5,
  }));
  const intervals = [...levels, ...levels].map(({ beforeMm, afterMm }, index) => ({
    get beforeMm(): number { reads++; return beforeMm; },
    afterMm, groups: [{ before: [], after: [], supported: index < 32, reason: null }],
  }));
  const result = joinRecoveryLevels({
    levels: [...levels].reverse(),
    loft: {
      sections: Array.from({ length: 33 }, (_, coordinateMm) => ({ coordinateMm, loops: [] })),
      intervals,
    },
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2],
    ranges: [{ firstTriangle: 0, triangleCount: 1 }],
    frame: { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] },
    open: [], borders: [], chordTolerance: 0.01, scale: 1,
  });
  assert.equal(reads, 64);
  assert.deepEqual(result.joins.map(({ interval }) => interval), levels.map((_, i) => 31 - i));
  assert.ok(result.joins.every(({ reason, triangleCount }) => reason === null && triangleCount === 0));
  assert.deepEqual(result.indices, [0, 1, 2]);
  assert.deepEqual(result.ranges, [{ firstTriangle: 0, triangleCount: 1 }]);
});
