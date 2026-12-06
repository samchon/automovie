import type { IAutoMovieRecoverySlabGraph } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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
