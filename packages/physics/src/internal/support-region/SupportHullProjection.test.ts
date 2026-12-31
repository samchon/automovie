import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { SupportHullProjection } from "./SupportHullProjection";

/** Contacts that only differ in where they are, on the plane `y = x / 4`. */
const arms = (places: readonly (readonly [number, number])[]) =>
  places.map(([x, z]) => ({ normal: { x: 0, y: 1, z: 0 }, arm: { x, y: x / 4, z }, pull: 0 }));
const SQUARE: readonly (readonly [number, number])[] = [[1, 1], [-1, -1], [0, 0], [1, -1], [-1, 1]];
const PUSHES: readonly IAutoMovieVector3[] = [
  { x: 0, y: 1, z: 0 },
  { x: 0.25, y: 1, z: -0.5 },
  { x: -0.5, y: 1, z: 0.125 },
];

/** Project and count the sorts that it takes. */
function sorted(bearings: ReturnType<typeof arms>, push: IAutoMovieVector3, order?: readonly number[]) {
  const spy = vi.spyOn(Array.prototype, "sort");
  try {
    const hull = SupportHullProjection.project(bearings, push, 2, 1e-6, order);
    return { hull, sorts: spy.mock.calls.length };
  } finally {
    spy.mockRestore();
  }
}

describe("SupportHullProjection", (): void => {
  test("takes an earlier order that still holds without sorting, to the same edges", (): void => {
    const bearings = arms(SQUARE);
    const first = sorted(bearings, PUSHES[0]!);
    assert.equal(first.sorts, 1);
    const order: number[] = first.hull!.map(({ index }) => index);
    assert.deepEqual([...order].sort(), [0, 1, 3, 4]);
    for (const push of PUSHES) {
      const again = sorted(bearings, push, order);
      assert.equal(again.sorts, 0);
      assert.deepEqual(again.hull, sorted(bearings, push).hull);
    }
  });

  test("builds the hull anew where the earlier order is not it", (): void => {
    const bearings = arms(SQUARE);
    const fresh = sorted(bearings, PUSHES[1]!).hull;
    const order: number[] = fresh!.map(({ index }) => index);
    // Turned the other way round, short of a corner, and through the point inside.
    for (const stale of [[...order].reverse(), order.slice(1), [...order.slice(0, 3), 2]]) {
      const again = sorted(bearings, PUSHES[1]!, stale);
      assert.equal(again.sorts, 1);
      assert.deepEqual(again.hull, fresh);
    }
    // A contact that has moved outside the kept corners.
    const moved = arms([...SQUARE.slice(0, 2), [3, 0], ...SQUARE.slice(3)]);
    const again = sorted(moved, PUSHES[1]!, order);
    assert.equal(again.sorts, 1);
    assert.deepEqual(again.hull, sorted(moved, PUSHES[1]!).hull);
    assert.ok(again.hull!.some(({ index }) => index === 2));
  });
});
