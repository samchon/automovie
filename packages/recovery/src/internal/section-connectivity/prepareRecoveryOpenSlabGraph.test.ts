import type { IAutoMovieRecoveryOpenSlabGraph } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareRecoveryOpenSlabGraph } from "./prepareRecoveryOpenSlabGraph";

describe("prepareRecoveryOpenSlabGraph", (): void => {
  /** A 1 x 2 mm rectangle of two faces rising from height 0 to 2. */
  function rectangle(
    patch: Partial<IAutoMovieRecoveryOpenSlabGraph.ISource> = {},
  ): IAutoMovieRecoveryOpenSlabGraph.ISource {
    return {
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
      ...patch,
    };
  }

  function query(
    patch: Partial<IAutoMovieRecoveryOpenSlabGraph.IQuery> = {},
  ): IAutoMovieRecoveryOpenSlabGraph.IQuery {
    return {
      beforeMm: 0.5,
      afterMm: 1.5,
      before: [],
      after: [],
      defects: [],
      candidates: [0, 1],
      ...patch,
    };
  }

  test("pairs nothing when no arcs are classified on either cut", (): void => {
    const result: IAutoMovieRecoveryOpenSlabGraph.IResult =
      prepareRecoveryOpenSlabGraph(rectangle())(query());
    assert.deepEqual(result.pairs, []);
    assert.deepEqual(result.diagnostics, []);
  });

  test("refuses sources whose arrays, canonical addresses or aliases disagree", (): void => {
    const refusals: readonly [IAutoMovieRecoveryOpenSlabGraph.ISource, RegExp][] = [
      [rectangle({ heights: [0, 0, 2] }), /arrays must align/u],
      [rectangle({ canon: Int32Array.of(0, 1, 2, 4) }), /idempotent canonical addresses/u],
      [rectangle({ canon: Int32Array.of(1, 0, 2, 3) }), /idempotent canonical addresses/u],
      [rectangle({ canon: Int32Array.of(0, 1, 2, 2) }), /identical positions and scalar heights/u],
    ];
    for (const [source, diagnostic] of refusals)
      assert.throws(() => prepareRecoveryOpenSlabGraph(source), diagnostic);
  });

  test("refuses queries with decreasing bounds or unordered candidates", (): void => {
    const observe = prepareRecoveryOpenSlabGraph(rectangle());
    const refusals: readonly [IAutoMovieRecoveryOpenSlabGraph.IQuery, RegExp][] = [
      [query({ beforeMm: 1.5, afterMm: 1.5 }), /bounds must be increasing/u],
      [query({ candidates: [1, 0] }), /increasing original face addresses/u],
      [query({ candidates: [0, 0] }), /increasing original face addresses/u],
      [query({ candidates: [0, 2] }), /increasing original face addresses/u],
    ];
    for (const [input, diagnostic] of refusals)
      assert.throws(() => observe(input), diagnostic);
  });
});
