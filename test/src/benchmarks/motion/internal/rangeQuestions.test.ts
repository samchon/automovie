import assert from "node:assert/strict";
import { test } from "vitest";

import { markSessions } from "./markSessions.ts";
import { rangeQuestions } from "./rangeQuestions.ts";

test.each([8, 16])("classify %i ranges by exact inputs independently of solver rounds", (count) => {
  const recorder = rangeQuestions(10);
  const coefficients = new Float64Array(8);
  const seen = new Set<string>();
  const intervals = new Set<string>();
  let calls = 0;
  for (const phase of [1, 2]) {
    for (let i = 0; i < count; ++i) {
      const from = i / count;
      const to = from + 1 / count;
      for (const order of [0, 1, 2]) for (const offset of [0, 4]) {
        coefficients[offset] = i;
        recorder.record({ coefficients, offset, from, to, order }, phase);
        ++calls;
        seen.add(JSON.stringify([i, from, to, order]));
        intervals.add(JSON.stringify([from, to]));
      }
    }
  }
  assert.equal(calls, 12 * count);
  assert.deepEqual(recorder.totals(), {
    "ranges.queries.distinct": seen.size,
    "ranges.queries.repeatWithinPhase": calls / 2,
    "ranges.queries.firstAgainInNewPhase": seen.size,
    "ranges.queries.unclassified": 0,
    "ranges.intervals.distinct": intervals.size,
    "ranges.intervals.repeatWithinPhase": calls - intervals.size * 2,
    "ranges.intervals.firstAgainInNewPhase": intervals.size,
    "ranges.intervals.unclassified": 0,
  });
});

test("a full table never mistakes a collision or a changed coefficient for reuse", () => {
  const recorder = rangeQuestions(1);
  const coefficients = new Float64Array(4);
  for (const value of [0, -0, 1, 0]) {
    coefficients[2] = value;
    recorder.record({ coefficients, offset: 0, from: 0, to: 1, order: 0 }, 1);
  }
  const counts = recorder.totals();
  assert.equal(counts["ranges.queries.distinct"], 2);
  assert.equal(counts["ranges.queries.unclassified"], 1);
  assert.equal(counts["ranges.queries.repeatWithinPhase"], 1);
  assert.equal(counts["ranges.intervals.distinct"], 1);
});

test("only counted cast trials send the cubic question to the observer", () => {
  const file = "packages/geometry/src/internal/cubic-piece/cubicRange.ts";
  const site = "const c1: number = coefficients[offset + 1]!;";
  const fields = /coefficients, offset, from, to, order/u;
  assert.doesNotMatch(markSessions().instrument(file, site), fields);
  assert.match(markSessions(true).instrument(file, site), fields);
});
