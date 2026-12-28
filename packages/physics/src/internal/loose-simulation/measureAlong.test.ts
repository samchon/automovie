import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { measureAlong } from "./measureAlong";

describe("measureAlong", (): void => {
  test("computes exact shortest-path distances on a scrambled chain in linear edge reads", (): void => {
    const segments: number = 80;
    const count: number = segments + 1;
    // Scrambled segment order forces Bellman-Ford sweeps to iterate O(N) passes, while Dijkstra reads each edge once.
    const rawCells: Uint32Array = new Uint32Array(2 * segments);
    const parents: Uint32Array = new Uint32Array(segments);
    for (let i: number = 0; i < segments; ++i) {
      const seg: number = (i * 37) % segments;
      rawCells[2 * i] = seg;
      rawCells[2 * i + 1] = seg + 1;
      parents[i] = i;
    }
    const rest: Float64Array = new Float64Array(3 * count);
    for (let i: number = 0; i < count; ++i) rest[3 * i] = i * 0.25;
    let cellReads: number = 0;
    const cells: Uint32Array = new Proxy(rawCells, {
      get: (target, prop, _receiver) => {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++cellReads;
        const val: unknown = Reflect.get(target, prop, target);
        return typeof val === "function" ? val.bind(target) : val;
      },
    });
    const { distances, ends } = measureAlong({ count, cells, parents }, rest, [0]);
    for (let i: number = 0; i < count; ++i) {
      assert.ok(Math.abs(distances[i]! - i * 0.25) < 1e-12);
      assert.equal(ends[i], 0);
    }
    // Single pass over cell edges reads each cell slot once (2*80 = 160), vs thousands under sweeps.
    assert.ok(cellReads <= 3 * segments, `expected <= ${3 * segments} cell reads, got ${cellReads}`);
  });
});
