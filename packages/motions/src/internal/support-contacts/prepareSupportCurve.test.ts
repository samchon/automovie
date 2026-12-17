import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCoreFilmTolerance } from "@automovie/core";

import { prepareSupportCurve } from "./prepareSupportCurve";

test("the support curve follows opposite excursions hidden at the middle", () => {
  const tolerance = AutoMovieCoreFilmTolerance.REFINEMENT / 2;
  // The support rises, then sinks by the same amount. Its endpoints
  // and midpoint all lie exactly on the linear root translation.
  const rise = (w: number): number => 0.02 * Math.sin(2 * Math.PI * w);
  let calls: number = 0;
  const result = prepareSupportCurve((w) => {
    ++calls;
    return [w, rise(w)];
  }, tolerance, 0.25);
  assert.ok(result.success);
  const prepared = calls;
  for (const w of [0.75, 0.25, 0.75, 0.375, 0.125]) {
    const [x, y] = result.value(w);
    assert.equal(x, w);
    assert.ok(Math.abs(y! - rise(w)) <= tolerance);
  }
  assert.equal(calls, prepared);
});

test("a stance jump at the time resolution reports the unsatisfied interval", () => {
  const result = prepareSupportCurve(
    (w) => [w < 0.5 ? 0 : 0.1],
    AutoMovieCoreFilmTolerance.REFINEMENT,
    1e-6,
  );
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /between pose shares/);
});
