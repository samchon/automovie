import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryOpenArcIncidence,
  IAutoMovieRecoveryOpenSlabGraph,
} from "../contracts";

import { cutRecoveryMeshLevel } from "../level-sections/cutRecoveryMeshLevel";
import { recoveryLevelSolids } from "../test/recovery/recoveryLevelSolids";
import { requireRecoveryValue } from "../test/requireRecoveryValue";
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
      requireRecoveryValue(requireRecoveryValue(prepareRecoveryOpenSlabGraph(rectangle()))(query()));
    assert.deepEqual(result.pairs, []);
    assert.deepEqual(result.diagnostics, []);
  });

  test("follows both border paths of a hole into the corner where they meet", (): void => {
    const { vertices, triangles }: recoveryLevelSolids.ISolid = recoveryLevelSolids.pierced("above");
    const source: IAutoMovieRecoveryOpenSlabGraph.ISource = {
      vertices,
      triangles,
      canon: Int32Array.from(vertices.keys()),
      heights: vertices.map(([, , z]): number => z),
    };
    const arcs = (level: number, side: "below" | "above", rims: boolean): IAutoMovieRecoveryOpenArcIncidence[] =>
      cutRecoveryMeshLevel(
        { vertices, triangles, canon: Int32Array.from(vertices.keys()) }, source.heights, triangles.keys(), level, side,
      ).map((contour): IAutoMovieRecoveryOpenArcIncidence => {
        const [first, last] = [contour.points[0]!, contour.points.at(-1)!];
        return {
          faces: contour.faces,
          ends: [
            { a: first.a, b: first.b, rim: rims ? contour.rims![0] : undefined },
            { a: last.a, b: last.b, rim: rims ? contour.rims![1] : undefined },
          ],
        };
      });
    const observe = requireRecoveryValue(prepareRecoveryOpenSlabGraph(source));
    const slab = (rims: boolean): IAutoMovieRecoveryOpenSlabGraph.IResult =>
      requireRecoveryValue(observe({
        beforeMm: 10,
        afterMm: 30,
        before: arcs(10, "above", rims),
        after: arcs(30, "below", rims),
        defects: [],
        candidates: [...triangles.keys()],
      }));
    const known: IAutoMovieRecoveryOpenSlabGraph.IResult = slab(true);
    assert.deepEqual(known.unresolved, []);
    // Both cuts run with the material on their left, so neither is turned.
    assert.deepEqual(known.pairs, [{ before: 0, after: 0, reverseAfter: false }]);
    // The corner alone does not tell the two ends apart.
    assert.match(slab(false).unresolved[0]!.reason, /no unique pair/u);
  });

  test("refuses sources whose arrays, canonical addresses or aliases disagree", (): void => {
    const refusals: readonly [IAutoMovieRecoveryOpenSlabGraph.ISource, RegExp][] = [
      [rectangle({ heights: [0, 0, 2] }), /arrays must align/u],
      [rectangle({ canon: Int32Array.of(0, 1, 2, 4) }), /idempotent canonical addresses/u],
      [rectangle({ canon: Int32Array.of(1, 0, 2, 3) }), /idempotent canonical addresses/u],
      [rectangle({ canon: Int32Array.of(0, 1, 2, 2) }), /identical positions and scalar heights/u],
    ];
    for (const [source, diagnostic] of refusals) {
      const refused: ReturnType<typeof prepareRecoveryOpenSlabGraph> = prepareRecoveryOpenSlabGraph(source);
      assert.equal(refused.success, false);
      assert.match(refused.errors[0]!.reason, diagnostic);
      assert.equal(refused.value, null);
    }
  });

  test("refuses queries with decreasing bounds or unordered candidates", (): void => {
    const observe = requireRecoveryValue(prepareRecoveryOpenSlabGraph(rectangle()));
    const refusals: readonly [IAutoMovieRecoveryOpenSlabGraph.IQuery, RegExp][] = [
      [query({ beforeMm: 1.5, afterMm: 1.5 }), /bounds must be increasing/u],
      [query({ candidates: [1, 0] }), /increasing original face addresses/u],
      [query({ candidates: [0, 0] }), /increasing original face addresses/u],
      [query({ candidates: [0, 2] }), /increasing original face addresses/u],
      [query({ before: [{ faces: new Set([0]), ends: [{ a: 0, b: 4 }, { a: 0, b: 2 }] }] }), /canonical source addresses/u],
    ];
    for (const [input, diagnostic] of refusals) {
      const refused: ReturnType<typeof observe> = observe(input);
      assert.equal(refused.success, false);
      assert.match(refused.errors[0]!.reason, diagnostic);
      assert.equal(refused.value, null);
    }
  });
});
