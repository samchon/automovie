import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndAlong } from "./ILooseEndAlong";
import { listPassed } from "./listPassed";
import { spanEnd } from "./spanEnd";
import { spotEnd } from "./spotEnd";

/** One pass of seconds 0 to 2 with the coefficients of its length. */
function curve(...coefficients: readonly number[]): IAutoMovieStagedCurve {
  return { kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.from(coefficients) };
}
/** A cord of three pieces with points 5 to 8, of 1, 2 and 1 metres. */
function end(at: IAutoMovieStagedCurve): ILooseEnd & { readonly along: ILooseEndAlong } {
  const along: ILooseEndAlong = {
    at,
    reaches: [[0, 1], [1, 3], [3, 4]].map(([from, to], k) => ({ piece: k, a: 5 + k, b: 6 + k, from, to })),
  };
  return { points: [5, 6, 7, 8], weights: [0, 0, 0, 0], mover: -1, rigid: -1, shift: -1, own: null, index: 0, along };
}

test("a cord that is given out runs through the place that holds it", (): void => {
  const given = end(curve(0.5, 1.5, 0, 0));
  assert.deepEqual([0, 1, 2].map((second) => {
    const { points, weights, along } = spotEnd(given, second);
    return [points, weights, along];
  }), [[[5, 6], [0.5, 0.5], undefined], [[6, 7], [0.5, 0.5], undefined], [[7, 8], [0.5, 0.5], undefined]]);
  const passed: readonly number[] = listPassed(given.along);
  assert.equal(passed.length, 2);
  for (const [k, second] of [1 / 3, 5 / 3].entries()) assert.ok(Math.abs(passed[k] - second) < 1e-12);
});

test("a place that comes back passes the same point twice", (): void => {
  // 2 u - u^2 rises to 1 at 1 and falls again, so the point at 1 is only touched there.
  const touched: readonly number[] = listPassed(end(curve(0, 2, -1, 0)).along);
  assert.ok(touched.every((second) => Math.abs(second - 1) < 1e-6));
  const passed: readonly number[] = listPassed(end(curve(0, 4, -2, 0)).along);
  assert.equal(passed.length, 2);
  assert.ok(Math.abs(passed[0] + passed[1] - 2) < 1e-12);
});

test("a time joins the place with the points that it passes in it alone", (): void => {
  const given: ILooseEnd = end(curve(0.5, 1.5, 0, 0));
  assert.deepEqual(spanEnd(given, 0, 0.2).points, [5, 6]);
  assert.deepEqual(spanEnd(given, 0, 0.5).points, [5, 6, 7]);
  // A length beyond the end of the cord is that end.
  assert.deepEqual(spanEnd(end(curve(9, 0, 0, 0)), 0, 2).points, [7, 8]);
  assert.deepEqual(spotEnd(end(curve(9, 0, 0, 0)), 1).weights, [0, 1]);
});
