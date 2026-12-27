import assert from "node:assert/strict";
import { test } from "vitest";

import { frameSamples } from "./frameSamples";

test("one traversal assigns weights in source order past a gap", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const entries = Array.from({ length: count + 1 }, (_, i) => String(i));
    const sources = entries.slice(1).reverse().map((entryId) => ({
      entryId, shotId: "repeat", shotSecond: Number(entryId),
    }));
    for (const [i, entry] of entries.entries())
      Object.defineProperty(entries, i, { get() { ++reads; return entry; } });
    const frame = { index: 0, productionSecond: 0, transition: null, sources, entries,
      weights: Array.from({ length: count + 1 }, (_, i) => i / count) };
    const [sample] = frameSamples({ frames: [frame] } as unknown as Parameters<typeof frameSamples>[0],
      { folder: "", prefix: "f", suffix: ".png", first: 0, step: 1, count: 1, digits: 1 });
    assert.ok(sample && "layers" in sample && sample.layers);
    assert.deepEqual(sample.layers.map(({ weight }) => weight), sources.map(({ shotSecond }) => shotSecond / count));
    assert.equal(reads, count + 1);
  }
});
