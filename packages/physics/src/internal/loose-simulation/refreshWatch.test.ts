import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseCase } from "./ILooseCase";
import type { ILooseCross } from "./ILooseCross";
import type { ILooseWatch } from "./ILooseWatch";
import { createSearchCache } from "./createSearchCache";
import { readLooseRule } from "./readLooseRule";
import { refreshWatch } from "./refreshWatch";
import { searchMeshes } from "./searchMeshes";

/** Triangle `number` of a list of unit right triangles. */
const COUNT: number = 4;
const SLACK: number = 0.02;

/** Two groups of two sheets each, ten metres apart. Every pair lies 5 mm over its partner. */
function prepare() {
  const rule = readLooseRule([], { body: 0, link: null, loose: 0 }, { body: 0, link: null, loose: 1 }, null, null, 0);
  const crosses: ReadonlyMap<number, ILooseCross> = new Map([
    [0 * COUNT + 1, { first: 0, second: 1, near: SLACK, rule }],
    [2 * COUNT + 3, { first: 2, second: 3, near: SLACK, rule }],
  ]);
  const one = {
    meshes: {
      facets: Uint32Array.from({ length: 3 * COUNT }, (_, i) => i),
      edges: Uint32Array.from(
        Array.from({ length: COUNT }, (_, m) => [3 * m, 3 * m + 1, 3 * m + 1, 3 * m + 2, 3 * m + 2, 3 * m]).flat(),
      ),
      points: Uint32Array.from({ length: 3 * COUNT }, (_, i) => i),
      joins: null,
    },
    matters: Array.from({ length: COUNT }, () => ({})),
    owners: Array.from({ length: 3 * COUNT }, (_, i) => Math.floor(i / 3)),
    cords: [],
    radii: new Float64Array(3 * COUNT).fill(0.01),
  } as unknown as Pick<ILooseCase, "meshes" | "matters" | "owners" | "cords" | "radii" | "work">;
  const places: Float64Array = new Float64Array(9 * COUNT);
  for (let m = 0; m < COUNT; ++m) {
    const x = m < 2 ? 0 : 10;
    const z = m % 2 === 0 ? 0 : 0.005;
    places.set([x, 0, z, x + 1, 0, z, x, 1, z], 9 * m);
  }
  const span = { crosses, searchCache: createSearchCache(3 * COUNT) };
  const known: ILooseWatch = { ...searchMeshes(one, span, places, SLACK), room: {} as never };
  return { one, crosses, places, span, known };
}

/** Shift the points of one matter. */
function shift(places: Float64Array, matter: number, by: number): Float64Array {
  const moved = places.slice();
  for (let k = 0; k < 3; ++k) moved[9 * matter + 3 * k] += by;
  return moved;
}

describe("refreshWatch", (): void => {
  test("lists what a search of all would list where only the searched group moved", (): void => {
    const { one, crosses, places, span, known } = prepare();
    const moved = shift(places, 3, 0.6);
    const found = refreshWatch(one, span, known, moved, [false, false, true, true]);
    const fresh = searchMeshes(one, { crosses, searchCache: createSearchCache(3 * COUNT) }, moved, SLACK);
    assert.ok(found.corners.length > 0 && found.edges.length > 0);
    assert.notDeepEqual(found.corners, known.corners);
    assert.deepEqual(found.corners, fresh.corners);
    assert.deepEqual(found.edges, fresh.edges);
    assert.deepEqual(found.cornerGaps, fresh.cornerGaps);
    assert.deepEqual(found.edgeGaps, fresh.edgeGaps);
    assert.deepEqual(found.places, moved);
    assert.equal(found.slack, known.slack);
    assert.equal(found.room, known.room);
  });

  test("keeps the pairs and the searched places of the groups that are not searched", (): void => {
    const { one, span, places, known } = prepare();
    const kept = known.places.slice();
    // The first group moves apart too, but it is not said to be stale.
    const moved = shift(shift(places, 1, 0.6), 3, 0.6);
    const found = refreshWatch(one, span, known, moved, [false, false, true, true]);
    const ofFirst = (corners: Uint32Array) => {
      const list: number[] = [];
      for (let at = 0; at < corners.length; at += 2)
        if (corners[at]! < 6) list.push(corners[at]!, corners[at + 1]!);
      return list;
    };
    assert.deepEqual(ofFirst(found.corners), ofFirst(known.corners));
    assert.deepEqual(found.places.subarray(0, 18), kept.subarray(0, 18));
    assert.deepEqual(found.places.subarray(18), moved.subarray(18));
    assert.deepEqual(known.places, kept, "the earlier search is not written");
  });
});
