import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILooseEnd } from "./ILooseEnd";
import type { ILooseEndAlong } from "./ILooseEndAlong";
import { createFindingReport } from "../findings/createFindingReport";
import { createStillMove } from "./createStillMove";
import { createUpright } from "./createUpright";
import { listPassed } from "./listPassed";
import { readEnd } from "./readEnd";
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
    reaches: [[0, 1], [1, 3], [3, 4]].map(([from, to], k) => ({ piece: k, a: 5 + k, b: 6 + k, from, to, rest: Float64Array.of(from, 0, 0, to, 0, 0) })),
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
  // Count coefficient reads through a proxy array: safeguarded Newton reads each piece's coefficients once, not 52 halvings.
  let coeffReads: number = 0;
  const rawCoeffs: readonly number[] = [0, 4, -2, 0];
  const countedCoeffs: Float64Array = new Proxy(Float64Array.from(rawCoeffs), {
    get: (target, prop, _receiver) => {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++coeffReads;
      const val: unknown = Reflect.get(target, prop, target);
      return typeof val === "function" ? val.bind(target) : val;
    },
  });
  const passed: readonly number[] = listPassed(
    end({ kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: countedCoeffs }).along,
  );
  assert.equal(passed.length, 2);
  assert.ok(Math.abs(passed[0]! + passed[1]! - 2) < 1e-12);
  // Old 52-halving loop called cubicValue 52*2 = 104 times (~416 coefficient reads); reading once per piece takes <= 16.
  assert.ok(coeffReads <= 16, `expected <= 16 coefficient reads, got ${coeffReads}`);
});

test("a place along a bent cord points as the cord does there, and turns evenly where it passes a point", (): void => {
  const root = { points: [], weights: [], mover: 0, rigid: -1, shift: -1, own: createUpright(), index: -1 };
  const one = { movers: [{ body: 0, link: 0, move: createStillMove(createUpright(), 0) }], rigids: [], shifts: [], report: createFindingReport("placeAlong"), distance: 0.001 };
  const { along, ...given } = end(curve(0.5, 1.5, 0, 0));
  const framed: ILooseEnd = { ...given, along: { ...along, axes: { statement: 1, root } } };
  // At rest it lies along x. Now it goes 1 m along x, 2 m along y and 1 m along x again. Its first point is point 5.
  const places: Float64Array = Float64Array.of(...new Array<number>(15).fill(0), 0, 0, 0, 1, 0, 0, 1, 2, 0, 2, 2, 0);
  const wayAt = (second: number): readonly number[] => {
    const { frame } = readEnd(one, framed, places, new Float64Array(0), second);
    assert.ok(frame);
    // The least turn about z leaves z, so nothing twists it.
    assert.ok(Math.abs(frame[11] - 1) < 1e-12);
    return [frame[3], frame[6], frame[9]];
  };
  // It passes the corners at 1/3 s and 5/3 s, halfway between the directions of both sides by their lengths.
  for (const [second, x, y] of [[1 / 3, 1, 2], [5 / 3, 1, 2]]) {
    const size: number = Math.sqrt(x * x + y * y);
    for (const shift of [-1e-9, 1e-9])
      for (const [axis, wanted] of [x / size, y / size, 0].entries())
        assert.ok(Math.abs(wayAt(second + shift)[axis] - wanted) < 1e-6, `${second} ${axis}`);
  }
  assert.deepEqual(one.report.findings, []);
});

test("a time joins the place with the points that it passes in it alone", (): void => {
  const given: ILooseEnd = end(curve(0.5, 1.5, 0, 0));
  assert.deepEqual(spanEnd(given, 0, 0.2).points, [5, 6]);
  assert.deepEqual(spanEnd(given, 0, 0.5).points, [5, 6, 7]);
  // Its axes are told by the next piece too.
  const root = { mover: 0, rigid: -1, shift: -1, own: null };
  assert.deepEqual(spanEnd({ ...given, along: { ...given.along!, axes: { statement: 1, root } } }, 0.5, 1).points, [5, 6, 7, 8]);
  // A length beyond the end of the cord is that end.
  assert.deepEqual(spanEnd(end(curve(9, 0, 0, 0)), 0, 2).points, [7, 8]);
  assert.deepEqual(spotEnd(end(curve(9, 0, 0, 0)), 1).weights, [0, 1]);
});
