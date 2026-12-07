import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { placeHumanFittedKeys } from "./placeHumanFittedKeys";

test("fits each key once, when its second is placed, and keeps keys aligned with seconds", () => {
  const fitted: number[] = [];
  const reads: { keys: readonly string[]; times: readonly number[] }[] = [];
  const placed = placeHumanFittedKeys({
    times: [0, 1, 2],
    fit(time: number): string {
      fitted.push(time);
      return `key ${time}`;
    },
    error(keys, times) {
      reads.push({ keys: [...keys], times: [...times] });
      return (time: number): number => (time === 0.25 ? 3 : time === 1.75 ? 2 : 1);
    },
  });

  assert.deepEqual(fitted, [0, 1, 2, 0.25, 1.75]);
  assert.deepEqual(placed.times, [0, 0.25, 1, 1.75, 2]);
  assert.deepEqual(placed.keys, placed.times.map((time: number): string => `key ${time}`));
  assert.deepEqual(reads.at(-1), { keys: placed.keys, times: placed.times });
});

test("refuses an unsplittable miss before fitting any second of that round", () => {
  const fitted: number[] = [];
  assert.throws(
    () =>
      placeHumanFittedKeys({
        times: [0, 0.003, 1],
        fit(time: number): number {
          fitted.push(time);
          return time;
        },
        // The narrow first interval misses most; the wide second one could split.
        error: () => (time: number): number => (time === 0.0015 ? 3 : time > 0.2 && time < 0.3 ? 2 : 1),
      }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.value === 0.0015,
  );
  assert.deepEqual(fitted, [0, 0.003, 1]);
});
