import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionRow } from "../IMotionRow.ts";
import { summarizeTrials } from "./summarizeTrials.ts";

function trial(wallMs: number, extra?: Readonly<Record<string, unknown>>): IMotionRow {
  return {
    workload: "sessions",
    input: { scene: "limb" },
    case: "undo",
    outcome: "measured",
    timing: { wallMs, cpuMs: wallMs },
    ...extra,
  };
}

test("matched trials retain the longest delay and pair repeats before sorting", () => {
  const { columns, ratios } = summarizeTrials(
    [trial(16), trial(4), trial(8), trial(2)],
    [trial(8), trial(8), trial(10), trial(1)],
  );
  assert.deepEqual(columns["timing.wallMs"], {
    base: { samples: 4, median: 6, least: 2, most: 16 },
    head: { samples: 4, median: 8, least: 1, most: 10 },
  });
  // The four ratios in request order are 0.5, 2, 1.25 and 0.5.
  assert.deepEqual(ratios["timing.wallMs"], {
    samples: 4, median: 0.875, least: 0.5, most: 2,
  });
});

test("different repeat counts or a sparse metric never produce a paired ratio", () => {
  const left = trial(1, { peakBytes: 4096 });
  const right = trial(2, { peakBytes: 8192 });
  const partial = summarizeTrials([left, trial(2)], [trial(1), right]);
  assert.deepEqual(partial.columns.peakBytes, {
    base: { samples: 1, median: 4096, least: 4096, most: 4096 },
    head: { samples: 1, median: 8192, least: 8192, most: 8192 },
  });
  assert.equal(partial.ratios.peakBytes, undefined);
  assert.deepEqual(summarizeTrials([left], [right, right]).ratios, {});
  assert.deepEqual(summarizeTrials([], []).columns, {});
});

test("a counted warm zero is measured work and never an elapsed time", () => {
  const base = trial(30, { work: { solves: 5, visits: 0 }, heapDelta: -2 });
  const head = trial(1, { work: { solves: 0, visits: 2 }, heapDelta: -1 });
  const { columns, ratios } = summarizeTrials([base], [head]);
  assert.deepEqual(Object.keys(columns).sort((a, b) => a < b ? -1 : a > b ? 1 : 0), [
    "heapDelta", "work.solves", "work.visits",
  ]);
  assert.deepEqual(ratios, {
    "work.solves": { samples: 1, median: 0, least: 0, most: 0 },
  });
  assert.equal(columns.heapDelta?.head?.median, -1);
  assert.equal(columns["work.visits"]?.base?.median, 0);
});

test("a one-sided retained allocation stays separate from peak memory", () => {
  const base = trial(1, { memory: { retainedBytes: 50, peakBytes: 100 } });
  const head = trial(2, { memory: { peakBytes: 200 } });
  const { columns, ratios } = summarizeTrials([base], [head]);
  assert.deepEqual(columns["memory.retainedBytes"], {
    base: { samples: 1, median: 50, least: 50, most: 50 },
  });
  assert.equal(ratios["memory.retainedBytes"], undefined);
  assert.equal(ratios["memory.peakBytes"]?.median, 2);
});
