import assert from "node:assert/strict";

import { test } from "vitest";

import { orderGarmentFeatures } from "./orderGarmentFeatures";

test("features come in the order of space, whatever order they had", () => {
  // Points along a line, listed in jumps.
  const count: number = 21;
  const places: number[] = Array.from({ length: count }, (_, i) => i * 8 % count);
  const ordered = orderGarmentFeatures(places.map((_, i) => [i]), places.flatMap((x) => [x, 0, 0]));
  assert.deepEqual(ordered.map(([i]) => places[i!]), Array.from({ length: count }, (_, i) => i));
});

test("each quarter of a full tree holds one corner of a square", () => {
  const side: number = 8;
  const cells: number[][] = Array.from({ length: side * side }, (_, i) => [i % side, Math.floor(i / side)]);
  const mixed: number[][] = cells.map((_, i) => cells[i * 27 % cells.length]!);
  const ordered = orderGarmentFeatures(mixed.map((_, i) => [i]), mixed.flatMap(([x, y]) => [x!, 0, y!]));
  for (let quarter: number = 0; quarter < 4; ++quarter) {
    const own: number[][] = ordered.slice(16 * quarter, 16 * (quarter + 1)).map(([i]) => mixed[i!]!);
    for (const axis of [0, 1]) {
      const at: number[] = own.map((cell) => cell[axis]!);
      assert.equal(Math.max(...at) - Math.min(...at), side / 2 - 1);
    }
  }
});

test("a surface without features has no order", () => {
  assert.deepEqual(orderGarmentFeatures([], []), []);
});
