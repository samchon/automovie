import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePlanViewerFrameTimesRequest } from "@automovie/interface";

import { planViewerFrameTimes } from "./planViewerFrameTimes";

describe("viewer frame times", () => {
  const film = { fps: 30, durationSeconds: 180 };

  test("reaches an aligned end only when the requested interval lands on it", () => {
    const range = { ...film, from: 120, to: 121 };
    assert.deepEqual(planViewerFrameTimes({ ...range, every: 20 }), [120, 3620 / 30]);
    const aligned = [120, 3610 / 30, 3620 / 30, 121];
    assert.deepEqual(planViewerFrameTimes({ ...range, every: 10 }), aligned);
    assert.deepEqual(planViewerFrameTimes({ ...range, step: 10 / 30 }), aligned);
  });

  test("starts at the next encoded second for an off-grid range", () => {
    assert.deepEqual(planViewerFrameTimes({ ...film, from: 0.01, to: 0.1, every: 1 }), [1 / 30, 2 / 30, 3 / 30]);
    assert.deepEqual(planViewerFrameTimes({ ...film, from: 150, to: 150, every: 5 }), [150]);
    assert.deepEqual(planViewerFrameTimes({ ...film, from: 0.001, to: 0.01, every: 1 }), []);
  });

  test("keeps explicit seconds while excluding the exact end from interval sampling", () => {
    const range = { fps: 4, durationSeconds: 1, from: 0, to: 1 };
    const encoded = [0, 0.25, 0.5, 0.75];
    assert.deepEqual(planViewerFrameTimes({ ...range, every: 1 }), encoded);
    assert.deepEqual(planViewerFrameTimes({ ...range, step: 0.25 }), encoded);
    assert.deepEqual(planViewerFrameTimes({ ...range, step: 0.01 }), encoded);

    const at = [150.4, 12, 150.4, 0];
    assert.deepEqual(planViewerFrameTimes({ ...film, at }), [0, 12, 150.4]);
    assert.deepEqual(at, [150.4, 12, 150.4, 0]);
    assert.deepEqual(planViewerFrameTimes({ fps: 4, durationSeconds: 1, at: [1, 0.13] }), [0.13, 1]);
  });

  test("refuses incomplete, mixed and invalid requests by the rule they violate", () => {
    const cases: readonly [IAutoMoviePlanViewerFrameTimesRequest, RegExp][] = [
      [{ ...film, at: [1], from: 0, to: 1, every: 1 }, /either at seconds/],
      [film, /either at seconds/],
      [{ ...film, from: 0, every: 1 }, /both from and to/],
      [{ ...film, from: 0, to: 1, every: 1, step: 0.1 }, /exactly one/],
      [{ ...film, from: 0, to: 1 }, /exactly one/],
      [{ ...film, from: 0, to: 1, every: 0 }, /positive whole/],
      [{ ...film, from: 0, to: 1, every: 0.5 }, /positive whole/],
      [{ ...film, from: 0, to: 1, step: 0 }, /step must be positive/],
      [{ ...film, from: 2, to: 1, every: 1 }, /range must satisfy/],
      [{ ...film, from: 170, to: 181, every: 1 }, /range must satisfy/],
      [{ ...film, at: [180.5] }, /lies outside/],
      [{ ...film, at: [] }, /at needs at least one/],
    ];
    for (const [request, reason] of cases)
      assert.throws(() => planViewerFrameTimes(request), reason);
  });
});

test("never widens a range across an adjacent exact boundary", () => {
  const from = 0.5 + Number.EPSILON;
  const to = 0.75 - Number.EPSILON;
  assert.deepEqual(planViewerFrameTimes({ from, to, fps: 4, durationSeconds: 1, every: 1 }), []);
});
