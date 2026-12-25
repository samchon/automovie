import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";
import { splitRecoveryLevelBorder } from "./splitRecoveryLevelBorder";
import { traceRecoveryLevelBorders } from "./traceRecoveryLevelBorders";

type Triangle = [number, number, number];

describe("traceRecoveryLevelBorders", (): void => {
  const SQUARE: AutoMovieVector3Tuple[] = [[0, 0, 0], [4, 0, 0], [4, 4, 0], [0, 4, 0], [0, 0, 4]];

  function trace(triangles: Triangle[]): IRecoveryLevelContour[] {
    return traceRecoveryLevelBorders(
      { vertices: SQUARE, triangles, canon: Int32Array.from(SQUARE.keys()) },
      SQUARE.map(([, , z]: AutoMovieVector3Tuple): number => z),
      triangles.keys(),
      0,
    );
  }

  test("runs once around a flat sheet, as its faces are wound, and not along their common edge", (): void => {
    for (const [triangles, expected] of [
      [[[0, 1, 2], [0, 2, 3]], [0, 1, 2, 3]],
      [[[0, 2, 1], [0, 3, 2]], [0, 3, 2, 1]],
    ] as [Triangle[], number[]][]) {
      const [border, ...others] = trace(triangles);
      assert.equal(others.length, 0);
      assert.equal(border!.closed, true);
      assert.deepEqual(border!.points.map(({ a }) => a), expected);
      assert.deepEqual([...border!.faces].sort(), [0, 1]);
    }
  });

  test("follows an open line below a wall, and nothing where a wall stands on a sheet", (): void => {
    const [line, ...others] = trace([[0, 1, 4]]);
    assert.equal(others.length, 0);
    assert.equal(line!.closed, false);
    assert.deepEqual(line!.points.map(({ a }) => a), [0, 1]);
    // The sheet runs along the foot of the wall against it, so the edge is no border.
    const joined = trace([[0, 1, 2], [0, 2, 3], [1, 0, 4]]);
    assert.deepEqual(joined.map(({ points }) => points.map(({ a }) => a)), [[1, 2, 3, 0]]);
  });

  test("is divided where other curves part, also over the place where it begins", (): void => {
    const [border] = trace([[0, 1, 2], [0, 2, 3]]);
    assert.deepEqual(splitRecoveryLevelBorder(border!, new Set()), [border]);
    const pieces = splitRecoveryLevelBorder(border!, new Set([border!.nodes[1]!, border!.nodes[3]!]));
    assert.deepEqual(pieces.map(({ points }) => points.map(({ a }) => a)), [[1, 2, 3], [3, 0, 1]]);
    assert.ok(pieces.every(({ closed }): boolean => !closed));
  });
});
