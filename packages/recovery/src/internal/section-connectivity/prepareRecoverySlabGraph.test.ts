import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieRecoverySlabGraph } from "@automovie/interface";

import { prepareRecoverySlabGraph } from "./prepareRecoverySlabGraph";

test("reuses prepared disconnected faces with crossed boundary order and no failed-query state", (): void => {
  const read = prepareRecoverySlabGraph({
    triangles: [[0, 1, 2], [3, 4, 5]],
    heights: [0, 1, 2, 0, 1, 2],
    canon: Int32Array.of(0, 1, 2, 3, 4, 5),
  });
  const query: Omit<IAutoMovieRecoverySlabGraph.IObserveInput, "triangles" | "canon" | "heights"> = {
    beforeMm: 1 / 4,
    afterMm: 7 / 4,
    before: [new Set([1]), new Set([0])],
    after: [new Set([0]), new Set([1])],
    defects: [],
  };
  const expected = [
    { before: [0], after: [1], supported: true, reason: null },
    { before: [1], after: [0], supported: true, reason: null },
  ];
  const first = read(query);
  assert.deepEqual(first, expected);
  assert.throws(() => read({ ...query, candidates: [1, 0] }), /increasing original face addresses/);
  assert.deepEqual(read(query), expected);
  assert.deepEqual(first, expected);
});

test("connects a boundary pair through one clipped face, reports defects, and refuses malformed admission or queries", (): void => {
  const source: IAutoMovieRecoverySlabGraph.IObserveInput = {
    triangles: [[0, 1, 2]],
    heights: [0, 1, 2],
    canon: Int32Array.of(0, 1, 2),
    beforeMm: 1 / 4,
    afterMm: 7 / 4,
    before: [new Set([0])],
    after: [new Set([0])],
    defects: [],
  };
  const read = prepareRecoverySlabGraph(source);
  assert.deepEqual(read(source), [
    { before: [0], after: [0], supported: true, reason: null },
  ]);
  assert.deepEqual(read({ ...source, defects: [new Set([0])] }), [
    {
      before: [0],
      after: [0],
      supported: false,
      reason: "Open, isolated or unrepresented source contour in this slab component",
    },
  ]);
  assert.throws(
    () => prepareRecoverySlabGraph({ ...source, canon: Int32Array.of(0, 1) }),
    /An aligned scalar chart is required/,
  );
  assert.throws(
    () => prepareRecoverySlabGraph({ ...source, triangles: [[0, 3, 2]] }),
    /Slab triangle addresses do not align with the scalar chart/,
  );
  assert.throws(() => read({ ...source, beforeMm: 7 / 4, afterMm: 1 / 4 }), /Increasing slab bounds/);
  assert.throws(() => read({ ...source, candidates: [1] }), /increasing original face addresses/);
  assert.throws(() => read({ ...source, before: [new Set([1])] }), /invalid source face/);
});
