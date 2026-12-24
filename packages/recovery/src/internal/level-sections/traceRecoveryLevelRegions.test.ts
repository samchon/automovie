import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { traceRecoveryLevelRegions } from "./traceRecoveryLevelRegions";

describe("traceRecoveryLevelRegions", (): void => {
  const points: [number, number][] = [
    [0, 0], [4, 0], [4, 4], [0, 4],
    [1, 1], [3, 1], [3, 3], [1, 3],
    [8, 4], [8, 8], [4, 8],
  ];
  const at = (i: number): [number, number] => points[i]!;
  const loop = (...ring: number[]): [number, number][] =>
    ring.map((from: number, i: number): [number, number] => [from, ring[(i + 1) % ring.length]!]);

  test("reads the side a piece looks to from the sense of its border", (): void => {
    assert.deepEqual(
      traceRecoveryLevelRegions(loop(0, 1, 2, 3), at).map(({ upward, holes }) => [upward, holes]),
      [[true, []]],
    );
    assert.deepEqual(traceRecoveryLevelRegions(loop(3, 2, 1, 0), at).map(({ upward }) => upward), [false]);
  });

  test("gives a hole to the piece around it", (): void => {
    const [ring, ...others] = traceRecoveryLevelRegions([...loop(0, 1, 2, 3), ...loop(7, 6, 5, 4)], at);
    assert.equal(others.length, 0);
    assert.equal(ring!.holes.length, 1);
    assert.deepEqual([...ring!.holes[0]!].sort(), [4, 5, 6, 7]);
  });

  test("keeps two pieces apart that meet in one corner", (): void => {
    const pieces = traceRecoveryLevelRegions([...loop(0, 1, 2, 3), ...loop(2, 8, 9, 10)], at);
    assert.deepEqual(pieces.map(({ outer }) => outer.length), [4, 4]);
    assert.ok(pieces.every(({ upward }): boolean => upward));
  });

  test("finds nothing between lines that run back on themselves", (): void => {
    assert.deepEqual(traceRecoveryLevelRegions([[0, 1], [1, 0]], at), []);
  });
});
