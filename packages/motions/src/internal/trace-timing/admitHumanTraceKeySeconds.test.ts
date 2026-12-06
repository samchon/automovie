import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanTraceKeySeconds } from "./admitHumanTraceKeySeconds";

function refusedOn(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal && error.axis === axis;
}

describe("admitHumanTraceKeySeconds", () => {
  test("pins the last key on the authored closing second", () => {
    // A rounding drift of the last key is replaced by the authored end exactly.
    assert.deepEqual(admitHumanTraceKeySeconds([1, 1.5, 2.9999999999], 3), [1, 1.5, 3]);
  });

  test("refuses an open end and a key that does not follow its predecessor", () => {
    assert.throws(() => admitHumanTraceKeySeconds([0, 1, 2], Infinity), refusedOn("end"));
    assert.throws(() => admitHumanTraceKeySeconds([0, 1, 1, 2], 2), refusedOn("end"));
    // The closing key lands on the previous one.
    assert.throws(() => admitHumanTraceKeySeconds([0, 1, 2], 1), refusedOn("end"));
  });
});
