import { AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { passesSheet } from "./passesSheet";
import { readSides } from "./readSides";

/** An even surface of squares at a height of 0, from -1 to 1. */
function lay(count: number, height: (x: number, z: number) => number = () => 0): AutoMovieGeometrySpatialSearchOperations.IRayHierarchy {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row: number = 0; row <= count; ++row)
    for (let column: number = 0; column <= count; ++column) {
      const [x, z]: readonly number[] = [(2 * column) / count - 1, (2 * row) / count - 1];
      positions.push(x, height(x, z), z);
    }
  for (let row: number = 0; row < count; ++row)
    for (let column: number = 0; column < count; ++column) {
      const a: number = row * (count + 1) + column;
      indices.push(a, a + count + 1, a + 1, a + 1, a + count + 1, a + count + 2);
    }
  return AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(positions, indices);
}

test("a way changes the side once, also through edges and corners", (): void => {
  const sheet = lay(8);
  // Every quarter of a square: middles, edges and corners of the triangles.
  for (let row: number = -15; row <= 15; ++row)
    for (let column: number = -15; column <= 15; ++column) {
      const [x, z]: readonly number[] = [column / 16, row / 16];
      assert.equal(passesSheet(sheet, [x, 1, z], [x, -1, z]), true, `straight at ${x} ${z}`);
      assert.equal(passesSheet(sheet, [0.25, 1, 0.25], [2 * x - 0.25, -1, 2 * z - 0.25]), true, `slanting at ${x} ${z}`);
      assert.equal(passesSheet(sheet, [x, 1, z], [x, 0.01, z]), false);
    }
  assert.equal(passesSheet(sheet, [1.5, 1, 0], [1.5, -1, 0]), false, "beside the end of the surface");
  // Into a fold and out of it again.
  const fold = lay(8, (x) => 1 - Math.abs(x));
  assert.equal(passesSheet(fold, [-0.9, 0.5, 0.1], [0.9, 0.5, 0.1]), false, "through both sides of a fold");
  assert.equal(passesSheet(fold, [-0.9, 0.5, 0.1], [0, 0.5, 0.1]), true, "into a fold");
});

test("the side of a solid holds however deep it goes in", (): void => {
  const sheet = lay(3);
  const [low, high]: [number, number] = [-0.1, 0.1];
  function at(height: number): readonly (readonly [number, number, number])[] {
    return [[-0.1, height + low, 0], [0.1, height + low, 0], [-0.1, height + high, 0], [0.1, height + high, 0]];
  }
  function awaysAt(height: number): readonly number[] {
    return at(height).map(([, y]) => Math.abs(y));
  }
  const first = readSides(sheet, at(0.05), awaysAt(0.05), null);
  assert.deepEqual(first.through, [true, true, false, false]);
  // More than half of it is behind the surface, and it is pushed back the way that it came.
  const second = readSides(sheet, at(-0.08), awaysAt(-0.08), first.kept);
  assert.deepEqual(second.through, [true, true, false, false]);
  assert.deepEqual([second.kept.corner, second.kept.through], [0, true]);
  const third = readSides(sheet, at(0.02), awaysAt(0.02), second.kept);
  assert.deepEqual(third.through, [true, true, false, false]);
  assert.deepEqual([third.kept.corner, third.kept.through], [2, false]);
  // Without a memory the same place is read from the other side.
  assert.deepEqual(readSides(sheet, at(-0.08), awaysAt(-0.08), null).through, [false, false, true, true]);
});
