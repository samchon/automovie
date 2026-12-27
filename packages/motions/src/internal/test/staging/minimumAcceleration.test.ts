import assert from "node:assert/strict";
import { test } from "vitest";

import { minimumAcceleration } from "./minimumAcceleration";

test("the endpoint acceleration bound is attained by a reversal of acceleration", () => {
  // +4 for three seconds, then -4 for one, starting at rest.
  assert.deepEqual(minimumAcceleration(4, 0, 28, 0, 8), { fixed: 4, freeEnd: 3.5, freeStart: 0.5 });
  assert.deepEqual(minimumAcceleration(4, 28, 0, -8, 0), { fixed: 4, freeEnd: 0.5, freeStart: 3.5 });
  assert.deepEqual(minimumAcceleration(2, 0, 1, 0, 0), { fixed: 1, freeEnd: 0.5, freeStart: 0.5 });
  assert.deepEqual(minimumAcceleration(2, 5, 1, -2, -2), { fixed: 0, freeEnd: 0, freeStart: 0 });
});

test("freeing both rates still cannot bridge a floor step starting at the inversion limit", () => {
  // Floor stand to seat, left foot, consecutive knots on each side of one second.
  const from = -24.999999999999638;
  const to = -21.759812664128916;
  const h = 1.0222222222222221 - 1;
  const cap = 10800;
  const need = minimumAcceleration(h, from, to, 0, 40.78105497922763);
  assert.ok(need.fixed > cap && need.freeEnd > cap && need.freeStart < cap);
  // The smallest admissible departure rate requires more room below the
  // starting position than the previous segment has above the lower stop.
  const departure = (to - from) / h - cap * h / 2;
  assert.ok(departure > 0 && departure / cap < 1 - 0.8741358711207727);
  assert.ok(from - departure * departure / (2 * cap) < -25);
});
