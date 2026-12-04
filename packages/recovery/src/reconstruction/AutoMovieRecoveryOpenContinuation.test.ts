import type { IAutoMovieRecoveryOpenSlabGraph } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import {
  AutoMovieRecoveryOpenContinuation,
  AutoMovieRecoveryOpenSlabGraph,
} from "../index";

describe("AutoMovieRecoveryOpenContinuation.prepareSlabGraph", () => {
  test("retains the open slab's reported connectivity when no arcs are classified", () => {
    const source: IAutoMovieRecoveryOpenSlabGraph.ISource = {
      vertices: [
        [0, 0, 0],
        [1, 0, 0],
        [1, 2, 0],
        [0, 2, 0],
      ],
      triangles: [
        [0, 1, 2],
        [0, 2, 3],
      ],
      canon: Int32Array.of(0, 1, 2, 3),
      heights: [0, 0, 2, 2],
    };
    const query: IAutoMovieRecoveryOpenSlabGraph.IQuery = {
      beforeMm: 0.5,
      afterMm: 1.5,
      before: [],
      after: [],
      defects: [],
      candidates: [0, 1],
    };
    const result =
      AutoMovieRecoveryOpenContinuation.prepareSlabGraph(source)(query);
    assert.deepEqual(result.pairs, []);
    assert.deepEqual(
      result,
      AutoMovieRecoveryOpenSlabGraph.prepare(source)(query),
    );
  });
});
