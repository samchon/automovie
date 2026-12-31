import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { createClearanceExhaustion } from "./createClearanceExhaustion";
import { prepareClearanceReader } from "./prepareClearanceReader";
import { readClearances } from "./readClearances";

test("an exhausted pair is searched once but reports every selected position", () => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: ["one", "two"].map((id) => ({
      parent: -1, line: null,
      solids: [{
        kind: "sphere" as const, id, material: "clay", radius: 0.5,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    })),
  });
  assert.ok(prepared.success);
  const bodies = prepared.value;
  const places = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1);
  const pairs = [0, 1].map((a) => ({ type: "apart" as const, a, b: 1 - a, gap: 1 }));
  const reader = prepareClearanceReader(bodies);
  let calls = 0;
  let exhausted = true;
  const state: NonNullable<Parameters<typeof readClearances>[1]> = {
    reader: {
      ...reader,
      readPair(type, a, b, gap, pose, near, report) {
        ++calls;
        if (exhausted && a === 0) report!(0.125);
        return reader.readPair(type, a, b, gap, pose, near);
      },
    },
    faults: [null, null], allValid: true, requiredPlaces: places.length,
    exhaustion: createClearanceExhaustion(), rows: new Uint32Array(pairs.length),
  };
  const request = { bodies, pairs, places };
  const first = readClearances(request, state, [0, 1, 0, 1, 0]);
  assert.ok(first.success);
  assert.equal(calls, 2);
  assert.deepEqual(first.warnings?.map((w) => [w.segments, w.value]),
    [0, 2, 4].map((i) => [["pairs", i], 0.125]));
  const mixed = readClearances(request, state, [1, 0, 9, 0]);
  assert.ok(!mixed.success);
  assert.equal(calls, 4);
  assert.deepEqual(mixed.errors.map((e) => e.segments), [["pairs", 2]]);
  assert.deepEqual(mixed.warnings?.map((w) => w.segments), [["pairs", 1], ["pairs", 3]]);
  exhausted = false;
  places[7] = 4;
  const last = readClearances(request, state, [0, 0]);
  assert.ok(last.success);
  assert.equal(calls, 5);
  assert.equal(last.warnings, undefined);
  assert.deepEqual(last.value.map((hit) => hit.distance), [3, 3]);
  assert.deepEqual(first.value.map((hit) => hit.distance), [1, 1, 1, 1, 1]);
});
