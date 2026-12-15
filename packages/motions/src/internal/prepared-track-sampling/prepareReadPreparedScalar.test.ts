import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedScalar } from "./prepareReadPreparedScalar";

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
