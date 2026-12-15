import { nclose } from "@automovie/config";
import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { preparePickUpBend } from "./preparePickUpBend";

test("each private grid splits only once, on the first nonzero change", (): void => {
  let reads: number = 0;
  const source: IAutoMovieMotionHumanPreparedCurve = {
    width: 1, degree: 1, times: [0, 1],
    get coefficients(): number[] {
      ++reads;
      return [2, -1];
    },
  };
  const bend: ReturnType<typeof preparePickUpBend> =
    preparePickUpBend(source, 0, 0.5, 1, true);
  const terminal: ReturnType<typeof preparePickUpBend> =
    preparePickUpBend(source, 0, 1, 1, true);
  assert.equal(bend([-0]), source);
  assert.equal(reads, 0);
  const first: IAutoMovieMotionHumanPreparedCurve = bend([0.25]);
  assert.ok(nclose(prepareReadPreparedScalar(first)(0.5), 1.75, 1e-12));
  assert.equal(reads, 2);
  assert.ok(nclose(prepareReadPreparedScalar(terminal([1]))(1), 2, 1e-12));
  assert.equal(reads, 3);
  for (const offset of [-0.5, 0.25, -0.5]) {
    const moved: IAutoMovieMotionHumanPreparedCurve = bend([offset]);
    assert.notEqual(moved.times, first.times);
    assert.notEqual(moved.coefficients, first.coefficients);
    const read: (time: number) => number = prepareReadPreparedScalar(moved);
    assert.ok(nclose(read(0.5), 1.5 + offset, 1e-12));
    assert.ok(nclose(read(1), 1, 1e-12));
    assert.ok(nclose(read(0.25), 1.75 + offset / 2, 1e-12));
  }
  assert.equal(bend([0]), source);
  assert.equal(reads, 3);
});

test("a live curve reads its changed source on the next bend", (): void => {
  const coefficients: number[] = [1];
  const bend: ReturnType<typeof preparePickUpBend> = preparePickUpBend(
    { width: 1, degree: 0, times: [0, 1], coefficients }, 0, 0.5, 1, false,
  );
  const before: (time: number) => number = prepareReadPreparedScalar(bend([1]));
  coefficients[0] = 2;
  assert.ok(nclose(prepareReadPreparedScalar(bend([1]))(0.5), 3, 1e-12));
  assert.ok(nclose(before(0.5), 2, 1e-12));
});
