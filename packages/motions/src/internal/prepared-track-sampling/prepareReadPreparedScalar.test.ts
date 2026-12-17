import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedScalar } from "./prepareReadPreparedScalar";

test("binds each stop once and skips the clock only for a complete hold", (): void => {
  function check(values: [number, number, ...number[]], held: boolean): void {
    const counts: number[] = values.map((): number => 0);
    const stops: [number, number, ...number[]] = [...values];
    let clocks: number = 0;
    for (const [index, value] of values.entries())
      Object.defineProperty(stops, index, {
        get(): number {
          counts[index] = counts[index]! + 1;
          return value;
        },
      });
    const read: (time: number) => number = prepareReadPreparedScalar({
      get times(): readonly number[] {
        ++clocks;
        return values.map((_: number, i: number): number => i);
      },
      width: 1, degree: 5, coefficients: [], stops,
    });
    // A minimum-jerk midpoint is exactly halfway between these dyadic stops.
    for (let i: number = values.length - 1; i > 0; --i) {
      assert.ok(Object.is(read(i), values[i]));
      assert.ok(nclose(read(i - 0.5), (values[i]! + values[i - 1]!) / 2, 0));
      assert.ok(Object.is(read(i - 1), values[i - 1]));
    }
    assert.equal(clocks, held ? 0 : 1);
    assert.deepEqual(counts, values.map((): number => 1));
  }
  check([1, 1], true);
  check([1, 2], false);
  check([-0, -0, -0], true);
  check([-0, 0, 0], false);
  check([1, 1, 1, 2, 3], false);
  check([1, 2, 2, 1], false);
});

test("a held hinge skips its clock but an interior excursion needs it", (): void => {
  let reads: number = 0;
  const stops: [number, number, number, number] = [-0, -0, -0, -0];
  const hinge: IAutoMovieMotionHumanPreparedCurve = {
    get times(): readonly number[] {
      ++reads;
      return [0, 1, 2, 3];
    },
    width: 1, degree: 5, coefficients: [], stops,
  };
  const held: (t: number) => number = prepareReadPreparedScalar(hinge);
  assert.equal(reads, 0);
  stops[1] = 2;
  const swing: (t: number) => number = prepareReadPreparedScalar(hinge);
  assert.ok(reads > 0);
  const bound: number = reads;
  // The minimum-jerk share equals exactly one half at the midpoint.
  for (const t of [0, 0.5, 1, 1.5, 2, 3, 1, -1, 4, 0.5, 0.5]) {
    assert.ok(Object.is(held(t), -0));
    assert.ok(nclose(swing(t), t === 1 ? 2 : t === 0.5 || t === 1.5 ? 1 : 0, 0));
  }
  assert.equal(reads, bound);
});

/**
 * Segment 0 on [0, 1] is 1 + 2u, segment 1 on [1, 3] is 3 - u + u^2, u the
 * time from the segment's start.
 */
test("reads a polynomial scalar in any time order without reading the curve again", () => {
  let reads: number = 0;
  const times: readonly number[] = [0, 1, 3];
  const coefficients: readonly number[] = [1, 2, 0, 0, 3, -1, 1, 0];
  const curve: IAutoMovieMotionHumanPreparedCurve = {
    get times(): readonly number[] {
      ++reads;
      return times;
    },
    get width(): 1 {
      ++reads;
      return 1;
    },
    get degree(): 3 {
      ++reads;
      return 3;
    },
    get coefficients(): readonly number[] {
      ++reads;
      return coefficients;
    },
  };
  const read = prepareReadPreparedScalar(curve);
  const prepared: number = reads;
  const expected: ReadonlyMap<number, number> = new Map([
    [0, 1],
    [0.5, 2],
    [1, 3],
    [2, 3],
    [2.5, 3.75],
    [3, 5],
  ]);
  const order: readonly number[] = [2.5, 0.5, 3, 0, 1, 2, 0.5, 2.5, 3, 0];
  for (const t of order) assert.ok(Math.abs(read(t) - expected.get(t)!) < 1e-12, `t=${t}`);
  // Sampling, shuffled and repeated, reads no property of the curve.
  assert.equal(reads, prepared);
});
