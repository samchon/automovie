import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMeshCriticalVertex,
  IAutoMovieRecoveryMeshSections,
} from "../contracts";

import { prepareRecoveryCriticalBrackets } from "./prepareRecoveryCriticalBrackets";

describe("prepareRecoveryCriticalBrackets", (): void => {
  function event(patch: Partial<IAutoMovieMeshCriticalVertex> = {}): IAutoMovieMeshCriticalVertex {
    return { level: 2, vertex: 7, p: [0, 0, 2], lower: 0, upper: 1, flat: false, manifold: true, border: false, planar: false, ...patch };
  }

  function bracket(
    criticals: IAutoMovieMeshCriticalVertex[],
    heights: readonly number[],
    levels: Set<number>,
  ) {
    const diagnostics: string[] = [];
    const gaps: IAutoMovieRecoveryMeshSections["topologyGaps"] = [];
    const result = prepareRecoveryCriticalBrackets(criticals, heights, levels, diagnostics, gaps);
    return { ...result, diagnostics, gaps };
  }

  test("cuts in the middle to the neighbouring heights, in place of the cuts between", (): void => {
    const levels: Set<number> = new Set([1, 1.75, 2, 3.5]);
    const simple = bracket([event()], [0, 1, 2, 3], levels);
    assert.deepEqual(simple.bracketed.map(({ before, after }) => [before, after]), [[1.5, 2.5]]);
    assert.deepEqual([...levels].sort((a, b) => a - b), [1, 1.5, 2.5, 3.5]);
    assert.equal(simple.unsupportedVertices.size, 0);
    assert.deepEqual([simple.diagnostics, simple.gaps], [[], []]);
  });

  test("goes as far beyond the last height as it stays before it", (): void => {
    const last = bracket([event()], [0, 1], new Set());
    assert.deepEqual(last.bracketed.map(({ before, after }) => [before, after]), [[1.5, 2.5]]);
  });

  for (const count of [32, 64])
    test(`visits the planned levels once for ${count} unsorted brackets`, (): void => {
      const heights = Array.from({ length: count }, (_, i) => 2 * i);
      const levels = new Set([...heights, -2, 2 * count]);
      let reads: number = 0;
      const iterate = levels.values.bind(levels);
      Object.defineProperty(levels, Symbol.iterator, {
        value: function* (): Generator<number> {
          for (const level of iterate()) {
            ++reads;
            yield level;
          }
        },
      });
      const events = heights.map((level, vertex) => event({ level, vertex })).reverse();
      const result = bracket(events, heights, levels);
      assert.deepEqual(result.bracketed.map(({ event }) => event), events);
      assert.deepEqual([...iterate()], [-2, 2 * count, 2 * count - 3, 2 * count - 1,
        ...heights.slice(0, -1).reverse().map((level) => level - 1)]);
      assert.ok(reads <= 2 * count + 3, `${reads} level visits`);
    });

  test("admits level neighbours and any number of branches", (): void => {
    for (const patch of [{ flat: true }, { lower: 5, upper: 5 }, { lower: 1, upper: 0 }])
      assert.equal(bracket([event(patch)], [0, 1, 2, 3], new Set()).unsupportedVertices.size, 0);
  });

  test("leaves a vertex without a closed fan unsupported", (): void => {
    const marked = bracket([event({ manifold: false })], [0, 1, 2, 3], new Set());
    assert.deepEqual([...marked.unsupportedVertices], [7]);
    assert.equal(marked.bracketed.length, 1);
    assert.deepEqual(marked.gaps, [{ beforeMm: 1.5, afterMm: 2.5, reason: marked.diagnostics[0]! }]);
  });

  test("finds no cut between two heights that are neighbouring numbers", (): void => {
    const levels: Set<number> = new Set([2]);
    const tight = bracket([event()], [2 - Number.EPSILON, 3], levels);
    assert.deepEqual(tight.bracketed, []);
    assert.deepEqual([...tight.unsupportedVertices], [7]);
    assert.equal(tight.gaps.length, 1);
    assert.deepEqual([...levels], [2]);
  });
});
