import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMeshCriticalVertex } from "../contracts";

import { prepareRecoverySlabEvents } from "./prepareRecoverySlabEvents";

test("places each critical vertex once with both closed sides and directed tips", (): void => {
  const counts: number[] = [];
  for (const size of [16, 32]) {
    let reads: number = 0;
    function event(vertex: number, level: number, lower: number, manifold: boolean): IAutoMovieMeshCriticalVertex {
      return {
        vertex, get level(): number { ++reads; return level; }, lower, upper: 1 - lower,
        p: [0, 0, level], flat: false, manifold, border: false, planar: false,
      };
    }
    const cuts = Array.from({ length: size + 1 }, (_, heightMm) => ({ heightMm }));
    const tips: IAutoMovieMeshCriticalVertex[] = [];
    const unresolved: IAutoMovieMeshCriticalVertex[] = [];
    for (let i: number = size - 1; i > 0; --i) {
      unresolved.push(event(i, i, 1, false));
      tips.push(event(2 * i, i, 0, true), event(2 * i + 1, i, 1, true));
    }
    const events = prepareRecoverySlabEvents(cuts, { unresolved, tips });
    assert.deepEqual(events.gaps.map(({ at, vertex }) => [at, vertex.vertex]),
      unresolved.map(({ vertex }) => [vertex, vertex]));
    for (let i: number = size; i > 0; --i) {
      const slab = events.read(i);
      const ids = [i, i - 1].filter((x) => x > 0 && x < size);
      assert.deepEqual(slab.unresolved.map(({ vertex }) => vertex), ids);
      assert.deepEqual(slab.tips.map(({ vertex }) => vertex), ids.map((x) => x === i ? 2 * x + 1 : 2 * x));
    }
    counts.push(reads);
  }
  assert.deepEqual(counts, [45, 93]);
});

test("separates the opening and closing sides of a repeated cut", (): void => {
  const point: IAutoMovieMeshCriticalVertex = {
    level: 1, vertex: 0, p: [0, 0, 1], lower: 0, upper: 1,
    flat: false, manifold: true, border: false, planar: false,
  };
  const closing = { ...point, vertex: 1, lower: 1, upper: 0 };
  const gap = { ...point, manifold: false };
  const events = prepareRecoverySlabEvents([0, 1, 1, 2].map((heightMm) => ({ heightMm })), {
    unresolved: [gap], tips: [point, closing, gap],
  });
  assert.deepEqual(events.gaps, [{ vertex: gap, at: 1 }]);
  assert.deepEqual(events.read(1), { unresolved: [gap], tips: [closing] });
  assert.deepEqual(events.read(3), { unresolved: [gap], tips: [point] });
});
