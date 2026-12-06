import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { floorHumanKnotTiming } from "../floor-support/floorHumanKnotTiming";
import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import { parametrizeHumanKnots } from "./parametrizeHumanKnots";
import { prepareReadHumanKnotTimingPosition } from "./prepareReadHumanKnotTimingPosition";
import { prepareReadHumanKnotTimingState } from "./prepareReadHumanKnotTimingState";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";

/** The grid's chord error, metres: toppra's `maxErrThreshold`. */
const PRECISION: number = 1e-4;

/** The caller's overshoot past a limit between TOPP-RA's gridpoints. */
const OVERSHOOT: number = 0.01;

function metre(): IHumanKnotTimingTimed {
  return parametrizeHumanKnots({
    positions: [[0], [1]],
    segments: [{ velocity: 1, acceleration: 1 }],
    precision: PRECISION,
    overshoot: OVERSHOOT,
  });
}

test("times a metre no faster than bang-coast-bang and rests at its knots", () => {
  // Under 1 m/s and 1 m/s², no rest-to-rest metre beats d/v + v/a = 2 s
  // (TOPP-RA, Pham and Pham 2018).
  const timed: IHumanKnotTimingTimed = metre();
  assert.ok(timed.end >= 2 - 1e-9);
  const position: (t: number) => number[] = prepareReadHumanKnotTimingPosition(timed);
  const state: (t: number) => IHumanQuinticSegmentState = prepareReadHumanKnotTimingState(timed);
  assert.ok(Math.abs(position(0)[0]!) <= 1e-12);
  assert.ok(Math.abs(position(timed.end)[0]! - 1) <= 1e-9);
  assert.ok(Math.abs(state(0).velocity[0]!) <= 1e-9);
});

test("keeps speed and acceleration within the overshoot past their limits", () => {
  const timed: IHumanKnotTimingTimed = metre();
  const state: (t: number) => IHumanQuinticSegmentState = prepareReadHumanKnotTimingState(timed);
  for (let k: number = 0; k * 0.01 <= timed.end; ++k) {
    const { velocity, acceleration }: IHumanQuinticSegmentState = state(k * 0.01);
    assert.ok(Math.abs(velocity[0]!) <= 1 + OVERSHOOT);
    assert.ok(Math.abs(acceleration[0]!) <= 1 + OVERSHOOT);
  }
});

test("refuses two coinciding consecutive knots", () => {
  assert.throws(() =>
    parametrizeHumanKnots({
      positions: [[0], [0]],
      segments: [{ velocity: 1, acceleration: 1 }],
      precision: PRECISION,
      overshoot: OVERSHOOT,
    }),
  );
});

/** Rounding of the stage programs' vertices, relative to a limit. */
const ROUNDING: number = 1e-9;

/** Instants each grid interval is read at, its ends included. */
const CHECK_POINTS: number = 9;

/** The state at every grid interval's instants above the floor. */
function reads(timed: IHumanKnotTimingTimed): IHumanQuinticSegmentState[] {
  const state: (t: number) => IHumanQuinticSegmentState = prepareReadHumanKnotTimingState(timed);
  const least: number = floorHumanKnotTiming(timed.stations.at(-1)!);
  const out: IHumanQuinticSegmentState[] = [];
  for (let i: number = 0; i + 1 < timed.gridpoints.length; ++i) {
    if ((timed.gridpoints[i + 1]! - timed.gridpoints[i]!) / 2 < least) continue;
    const from: number = timed.times[i]!;
    const span: number = timed.times[i + 1]! - from;
    for (let k: number = 0; k < CHECK_POINTS; ++k) {
      out.push(state(from + (span * k) / (CHECK_POINTS - 1)));
    }
  }
  return out;
}

test("times an acceleration-bound metre between bang-bang and minimum jerk", () => {
  // No rest-to-rest metre under 1 m/s² beats bang-bang, 2 √(L / a) = 2 s; the
  // minimum-jerk path peaks at (10 / √3) L / T², feasible at √(10 / √3) s.
  const timed: IHumanKnotTimingTimed = parametrizeHumanKnots({
    positions: [[0], [1]],
    segments: [{ velocity: 1e3, acceleration: 1 }],
    precision: PRECISION,
    overshoot: OVERSHOOT,
  });
  assert.ok(timed.end >= 2);
  assert.ok(timed.end <= Math.sqrt(10 / Math.sqrt(3)));
  for (const { acceleration } of reads(timed))
    assert.ok(Math.abs(acceleration[0]!) <= 1 + OVERSHOOT + ROUNDING);
});

test("times a rate-bound metre between L / v and minimum jerk and ends at rest", () => {
  // At least L / v = 2 s; the minimum-jerk peak 15 L / (8 T) meets 0.5 m/s
  // at 3.75 s.
  const timed: IHumanKnotTimingTimed = parametrizeHumanKnots({
    positions: [[0], [1]],
    segments: [{ velocity: 0.5, acceleration: 1e3 }],
    precision: PRECISION,
    overshoot: OVERSHOOT,
  });
  assert.ok(timed.end >= 2);
  assert.ok(timed.end <= 3.75);
  for (const { velocity } of reads(timed))
    assert.ok(Math.abs(velocity[0]!) <= 0.5 * (1 + OVERSHOOT) + ROUNDING);
  assert.ok(Math.abs(prepareReadHumanKnotTimingPosition(timed)(timed.end)[0]! - 1) <= 1e-12);
  assert.equal(prepareReadHumanKnotTimingState(timed)(timed.end).velocity[0], 0);
});

test("keeps each interval's and a knot's own rate limit", () => {
  // Stations are the chords over their limits, 0, 1 and 1 + 1 / 0.25 = 5.
  const timed: IHumanKnotTimingTimed = parametrizeHumanKnots({
    positions: [[0], [1], [2]],
    segments: [
      { velocity: 1, acceleration: 1e3 },
      { velocity: 0.25, acceleration: 1e3 },
    ],
    knots: [null, { velocity: 0.1, acceleration: 1e3 }, null],
    precision: PRECISION,
    overshoot: OVERSHOOT,
  });
  assert.deepEqual([...timed.stations], [0, 1, 5]);
  assert.ok(timed.end >= 5);
  const state: (t: number) => IHumanQuinticSegmentState = prepareReadHumanKnotTimingState(timed);
  const knot: number = timed.times[timed.gridpoints.indexOf(1)]!;
  assert.ok(Math.abs(state(knot).velocity[0]!) <= 0.1 + ROUNDING);
  timed.gridpoints.forEach((s: number, i: number): void => {
    if (s > 1)
      assert.ok(Math.abs(state(timed.times[i]!).velocity[0]!) <= 0.25 * (1 + OVERSHOOT) + ROUNDING);
  });
});

test("leaves at the resolution floor intervals lasting a thousandth of a frame at most", () => {
  // 2 m under 2 m/s and 1 m/s² cannot reach its rate, so the acceleration
  // limit binds; the grid is bisected wherever the closed-form excess passes
  // the overshoot, down to the floor (`floorHumanKnotTiming`).
  const timed: IHumanKnotTimingTimed = parametrizeHumanKnots({
    positions: [[0], [2]],
    segments: [{ velocity: 2, acceleration: 1 }],
    precision: PRECISION,
    overshoot: OVERSHOOT,
  });
  const least: number = floorHumanKnotTiming(timed.stations.at(-1)!);
  let floored: number = 0;
  for (let i: number = 0; i + 1 < timed.gridpoints.length; ++i)
    if ((timed.gridpoints[i + 1]! - timed.gridpoints[i]!) / 2 < least)
      floored += timed.times[i + 1]! - timed.times[i]!;
  assert.ok(floored <= 1 / 24 / 1000, `${floored} s at the floor`);
  for (const { velocity, acceleration } of reads(timed)) {
    assert.ok(Math.abs(acceleration[0]!) <= 1 + OVERSHOOT + ROUNDING);
    assert.ok(Math.abs(velocity[0]!) <= 2 * (1 + OVERSHOOT) + ROUNDING);
  }
});
