import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { placeHumanKeys } from "./placeHumanKeys";

test("places off-midpoint keys in both failing intervals before refitting", () => {
  const required: readonly number[] = Object.freeze([0, 1, 2]);
  const fits: (readonly number[])[] = [];
  const placed: number[] = placeHumanKeys({
    times: required,
    error(times) {
      fits.push([...times]);
      return (time: number): number =>
        time === 0.25 ? 3 : time === 1.75 ? 2 : 1;
    },
  });

  assert.deepEqual(placed, [0, 0.25, 1, 1.75, 2]);
  assert.deepEqual(fits, [[0, 1, 2], [0, 0.25, 1, 1.75, 2]]);
  assert.deepEqual(required, [0, 1, 2]);
});

test("reports the largest unresolved miss below the minimum spacing", () => {
  assert.throws(
    () =>
      placeHumanKeys({
        times: [0, 0.003],
        error: () => (time: number): number => (time === 0.0015 ? 2 : 1),
      }),
    (error: unknown): boolean => {
      assert.ok(error instanceof AutoMovieMotionHumanRefusal);
      assert.equal(error.kind, "parameter");
      assert.equal(error.axis, "to");
      assert.equal(error.value, 0.0015);
      assert.equal(error.fix, "give the path more time");
      return true;
    },
  );
});
