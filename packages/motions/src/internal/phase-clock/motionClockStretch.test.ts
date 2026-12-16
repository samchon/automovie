import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionClock } from "@automovie/interface";

import { motionClock } from "./motionClock";
import { motionClockStretch } from "./motionClockStretch";
import { requireMotionValue } from "../test/motions/requireMotionValue";

test("integrates the factor of each span while preserving coincident instants", () => {
  const input: IAutoMovieMotionClock = motionClock(6, [
    { name: "ready", time: 1 },
    { name: "touch", time: 1 },
    { name: "release", time: 3 },
  ]);

  const factors: Record<string, number> = { start: 2, ready: 5, touch: 0.5, release: 0.25 };
  const openings: string[] = [];
  const timed: IAutoMovieMotionClock = requireMotionValue(motionClockStretch(
    input, (opening: string): number => {
      openings.push(opening);
      return factors[opening]!;
    },
  ));
  assert.deepEqual(openings, ["start", "ready", "touch", "release"]);

  assert.deepEqual(timed.instants, [
    { name: "ready", time: 2 },
    { name: "touch", time: 2 },
    { name: "release", time: 3 },
  ]);
  assert.equal(timed.end, 3.75);
  assert.equal(input.time("ready"), 1);
  assert.equal(input.end, 6);
});

test("identifies the first span whose factor is invalid even if that span is empty", () => {
  const input: IAutoMovieMotionClock = motionClock(6, [
    { name: "ready", time: 1 },
    { name: "touch", time: 1 },
  ]);

  for (const invalid of [0, -1, Infinity, NaN]) {
    const factors: Record<string, number> = { start: 2, ready: invalid, touch: -1 };
    assert.throws(
      (): ReturnType<typeof motionClockStretch> =>
        motionClockStretch(input, (opening: string): number => factors[opening]!),
      { message: 'The span "ready" opens is stretched by a positive factor' },
    );
  }
});
