import type { IAutoMovieRecoverySlabGraph } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { observeRecoverySlabGraph } from "./observeRecoverySlabGraph";
import { prepareRecoverySlabGraph } from "./prepareRecoverySlabGraph";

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

test("connects a boundary pair through the one clipped face and reports a local defect", (): void => {
  assert.deepEqual(observeRecoverySlabGraph(source), [
    { before: [0], after: [0], supported: true, reason: null },
  ]);
  assert.deepEqual(observeRecoverySlabGraph({ ...source, defects: [new Set([0])] }), [
    {
      before: [0],
      after: [0],
      supported: false,
      reason: "Open, isolated or unrepresented source contour in this slab component",
    },
  ]);
});

test("refuses malformed source admission and malformed slab queries separately", (): void => {
  assert.throws(
    () => prepareRecoverySlabGraph({ ...source, canon: Int32Array.of(0, 1) }),
    /An aligned scalar chart is required/,
  );
  assert.throws(
    () => prepareRecoverySlabGraph({ ...source, triangles: [[0, 3, 2]] }),
    /Slab triangle addresses do not align with the scalar chart/,
  );
  const read = observeRecoverySlabGraph;
  assert.throws(() => read({ ...source, beforeMm: 7 / 4, afterMm: 1 / 4 }), /Increasing slab bounds/);
  assert.throws(() => read({ ...source, candidates: [1] }), /increasing original face addresses/);
  assert.throws(() => read({ ...source, before: [new Set([1])] }), /invalid source face/);
});
