import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planInspectionTrailTimes } from "./planInspectionTrailTimes";

test("samples whole ticks within the reach on both sides of the second", () => {
  assert.deepEqual(planInspectionTrailTimes({ request: { reach: 1, ticks: 2 }, seconds: 5, durationSeconds: 10 }), [4, 4.5, 5, 5.5, 6]);
});

test("clips the reach at the start and the end of the subject", () => {
  assert.deepEqual(planInspectionTrailTimes({ request: { reach: 2, ticks: 1 }, seconds: 0.5, durationSeconds: 1 }), [0.5]);
  assert.deepEqual(planInspectionTrailTimes({ request: { reach: 2, ticks: 2 }, seconds: 0.5, durationSeconds: 1 }), [0, 0.5, 1]);
});

test("refuses a non-positive running time, a second outside it, a non-positive reach or rate and too many samples", () => {
  assert.throws(() => planInspectionTrailTimes({ request: { reach: 1, ticks: 1 }, seconds: 0, durationSeconds: 0 }), {
    message: "Trail running time 0 is not a positive number of seconds",
  });
  assert.throws(() => planInspectionTrailTimes({ request: { reach: 1, ticks: 1 }, seconds: 3, durationSeconds: 2 }), {
    message: "Trail second 3 is outside the subject's 2 seconds",
  });
  assert.throws(() => planInspectionTrailTimes({ request: { reach: 0, ticks: 1 }, seconds: 1, durationSeconds: 2 }), {
    message: "Trail reach 0 and ticks 1 are not positive numbers",
  });
  // 600 ticks either side plus the second itself is 1201; one more tick is too many.
  assert.equal(planInspectionTrailTimes({ request: { reach: 1, ticks: 600 }, seconds: 1, durationSeconds: 2 }).length, 1201);
  assert.throws(() => planInspectionTrailTimes({ request: { reach: 1, ticks: 601 }, seconds: 1, durationSeconds: 2 }), {
    message: "A trail can request at most 1201 samples",
  });
});
