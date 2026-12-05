import type { IAutoMovieMotionManner } from "@automovie/interface";

import { stretchTimetable } from "./stretchTimetable";

import { assert, test } from "../../../../../test/src/support/unit";

const NEUTRAL: IAutoMovieMotionManner.IModifiers = {
  tempo: 1,
  hold: 1,
  extent: 1,
  curvature: 1,
  bend: 1,
  step: 1,
  swing: 1,
};

test("enters and leaves over 1.5 s around the held seconds", () => {
  const clock = stretchTimetable(20, NEUTRAL);
  assert.equal(clock.time("enter"), 0);
  assert.equal(clock.time("reachEnd"), 1.5);
  assert.equal(clock.time("release"), 21.5);
  assert.equal(clock.end, 23);
  // The weight shifts halfway in and lowers halfway out.
  assert.equal(clock.time("shifted"), 0.75);
  assert.equal(clock.time("lowered"), 22.25);
});

test("scales the entry and exit by the tempo and the hold by the hold factor", () => {
  // Tempo 2, hold factor 0.5: entry 3 s, hold 20 * 0.5 = 10 s, exit 3 s.
  const clock = stretchTimetable(20, { ...NEUTRAL, tempo: 2, hold: 0.5 });
  assert.equal(clock.time("reachEnd"), 3);
  assert.equal(clock.time("release"), 13);
  assert.equal(clock.end, 16);
  assert.equal(clock.time("shifted"), 1.5);
  assert.equal(clock.time("lowered"), 14.5);
});

test("keeps the phrase instants in order with a zero hold", () => {
  const clock = stretchTimetable(0, NEUTRAL);
  assert.equal(clock.time("reachEnd"), clock.time("release"));
  assert.equal(clock.end, 3);
  const times: number[] = clock.instants.map(({ time }) => time);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
});
