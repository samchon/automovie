import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieMotionHumanWalkPace } from "@automovie/interface";

import type { IWalkPace } from "./IWalkPace";
import { WALK_PACE_FIRST } from "./WALK_PACE_FIRST";
import { prepareWalkPace } from "./prepareWalkPace";

// 4 m at 1.2 m/s, the swing 0.4 of a period, the period the step's own time.
const PROPS: IAutoMovieMotionHumanWalkPace.IProps = {
  distance: 4,
  speed: 1.2,
  ratio: 0.4,
  period: (t: number): number => t,
};

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

test("lays a standing start's steps one period apart from its initiation", () => {
  const pace: IWalkPace = prepareWalkPace({ ...PROPS, steps: 6, longest: 0.8 });
  assert.equal(pace.steps, 6);
  assert.equal(pace.first, WALK_PACE_FIRST);
  assert.equal(pace.swing, 0.4 * pace.period);
  assert.equal(pace.last, pace.first + pace.swing + 6 * pace.period);
  // Double support shares the step: the landing lies half a step ahead.
  assert.equal(pace.front, 0.5);
  assert.ok(pace.period >= 0.8 / 1.2);
});

test("keeps a called period", () => {
  const pace: IWalkPace = prepareWalkPace({ ...PROPS, called: true, steps: 6, longest: 0.8 });
  assert.equal(pace.period, 0.8 / 1.2);
});

test("carries the pelvis from rest over the whole distance by the last heel strike, never back", () => {
  // Both smooth-step ramps integrate to half their length, so the cruise
  // speed v = D / (last − (up + down) / 2) lands the pelvis on the distance.
  const pace: IWalkPace = prepareWalkPace({ ...PROPS, steps: 6, longest: 0.8 });
  assert.equal(pace.progress(0), 0);
  near(pace.progress(pace.last), 4);
  assert.equal(pace.progress(pace.last + 1), pace.progress(pace.last));
  let before: number = 0;
  for (let k: number = 1; k <= 200; ++k) {
    const now: number = pace.progress((pace.last * k) / 200);
    assert.ok(now >= before - 1e-12, `falls back at ${(pace.last * k) / 200}`);
    before = now;
  }
});

test("ramps from an entry speed and still covers the distance", () => {
  const still: IWalkPace = prepareWalkPace({ ...PROPS, steps: 6, longest: 0.8 });
  const moving: IWalkPace = prepareWalkPace({ ...PROPS, entrySpeed: 1, steps: 6, longest: 0.8 });
  near(moving.progress(moving.last), 4);
  // The entry speed carries the pelvis further early on.
  assert.ok(moving.progress(0.3) > still.progress(0.3));
});

test("follows a way set from outside", () => {
  const pace: IWalkPace = prepareWalkPace({
    ...PROPS,
    travel: (t: number): number => Math.min(1, t / 4),
    steps: 5,
    longest: 0.8,
  });
  assert.equal(pace.period, 0.8 / 1.2);
  assert.equal(pace.progress(2), 2);
  assert.equal(pace.progress(pace.last), 4);
});

test("cruises a run at the asked speed when the steps divide the way short", () => {
  // The sprint of the 10 m capture: seven steps under the 1.711 m longest one
  // leave a 1.47 m cruising step. The cadence quickens to hold the speed.
  const pace: IWalkPace = prepareWalkPace({
    distance: 9.95,
    speed: 6.71,
    ratio: 1.5,
    period: (t: number): number => t,
    steps: 7,
    longest: 1.711,
  });
  assert.ok(pace.stride < 1.711);
  near(pace.stride / pace.period, 6.71);
  near(pace.progress(pace.last), 9.95);
});
