import assert from "node:assert/strict";
import { test } from "vitest";

import { readFacetRoom } from "./readFacetRoom";

test("what was read of a triangle bounds its distance by the corner that went farthest", (): void => {
  const facets: Map<number, Float64Array> = new Map([[2, Float64Array.of(0.5, 0, 0, 0, 1, 0, 0, 0, 1, 0)]]);
  const ask = (slot: number, ...lies: readonly number[]): number => readFacetRoom({ facets }, slot, Float64Array.from(lies));
  const near = (value: number, expected: number): void => assert.ok(Math.abs(value - expected) <= 1e-12, `${value}`);

  near(ask(2, 0, 0, 0, 1, 0, 0, 0, 1, 0), 0.5);
  // One corner stays, one goes by 0.1 and one by 0.3 metres.
  near(ask(2, 0, 0, 0, 1, 0, 0.1, 0, 1, -0.3), 0.2);
  // A place between the corners never goes farther: here the plane z = -0.5 lies below, and the triangle tips towards it.
  const heights: readonly number[] = [-0.05, -0.2, 0.1];
  const bound: number = ask(2, 0, 0, heights[0]!, 1, 0, heights[1]!, 0, 1, heights[2]!);
  for (const [u, v] of [[0, 0], [1, 0], [0, 1], [0.3, 0.3], [0.5, 0.5]] as const)
    assert.ok(bound <= 0.5 + (1 - u - v) * heights[0]! + u * heights[1]! + v * heights[2]! + 1e-12);
  assert.equal(ask(3, 0, 0, 0, 1, 0, 0, 0, 1, 0), -Infinity);
});
