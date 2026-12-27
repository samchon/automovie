import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";
import { arrowLines } from "./arrowLines";

test("draws a shaft and four head strokes a quarter back from the tip", () => {
  const lines: number[] = arrowLines([9, 9, 9, 1, 0, 0], [0, 0, 0, 4, 0, 0], 1);
  assert.equal(lines.length, 30);
  assert.deepEqual(lines.slice(0, 6), [1, 0, 0, 5, 0, 0]);
  // Every head stroke starts at the tip and ends one unit back, half a unit to a side.
  for (let stroke: number = 0; stroke < 4; ++stroke) {
    const at: number = 6 + stroke * 6;
    assert.deepEqual(lines.slice(at, at + 3), [5, 0, 0]);
    assert.equal(lines[at + 3], 4);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(lines[at + 4]!, lines[at + 5]!) - 0.5) < 1e-12);
  }
});

test("collapses a zero vector's head onto its tip", () => {
  const lines: number[] = arrowLines([1, 2, 3], [0, 0, 0], 0);
  assert.deepEqual(lines, [1, 2, 3, ...Array.from({ length: 9 }, (): number[] => [1, 2, 3]).flat()]);
});
