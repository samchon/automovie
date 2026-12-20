import assert from "node:assert/strict";
import { test } from "vitest";

import { productionSchedule } from "../production-scheduling/productionSchedule";
import { createTestProduction } from "../test/engine/createTestProduction";

test("publishes central frame ownership even for occurrences with no live frames", (): void => {
  const schedule = productionSchedule(createTestProduction([
    { shot: "a", duration: 0.7 },
    { shot: "b", duration: 0.1 },
    { shot: "a", duration: 1.2 },
    { shot: "c", duration: 0.1 },
  ], 2));
  assert.deepEqual(schedule.deliveredCut.map((row) => row.liveFrames),
    [[0, 2], [2, 2], [2, 4], [4, 4]]);
});

test("keeps both central and visible trims through a transition", (): void => {
  const schedule = productionSchedule(createTestProduction([
    { shot: "a", duration: 1, dissolve: 0.125 },
    { shot: "b", duration: 0.5, start: 0.25, rate: 2 },
    { shot: "c", duration: 0.75 },
  ], 2));
  assert.deepEqual(schedule.deliveredCut.map((row) => row.liveFrames), [[0, 2], [2, 3], [3, 4]]);
  const [a, b] = schedule.deliveredCut;
  assert.equal(a?.play?.trim.duration, 1.125);
  assert.equal(a?.play?.central.duration, 1);
  assert.equal(b?.play?.trim.start, 0.25);
  assert.equal(b?.play?.playbackRate, 2);
});

test("refuses a production without entries", (): void => {
  assert.throws(() => createTestProduction([], 2), /entries|empty|play/i);
});
