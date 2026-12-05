import { TestValidator } from "@nestia/e2e";

import type { IHumanKnotTimingExcessExcess } from "../../../../../packages/motions/src/internal/posture-curves/IHumanKnotTimingExcessExcess";
import type { IHumanKnotTimingLimit } from "../../../../../packages/motions/src/internal/posture-curves/IHumanKnotTimingLimit";
import type { IHumanKnotTimingTimed } from "../../../../../packages/motions/src/internal/posture-curves/IHumanKnotTimingTimed";
import type { IHumanQuinticSegmentSegment } from "../../../../../packages/motions/src/internal/posture-curves/quintic/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "../../../../../packages/motions/src/internal/posture-curves/quintic/IHumanQuinticSegmentState";
import { floorHumanKnotTiming } from "../../../../../packages/motions/src/internal/floor-support/floorHumanKnotTiming";
import { parametrizeHumanKnots } from "../../../../../packages/motions/src/internal/posture-curves/parametrizeHumanKnots";
import { prepareHumanKnotTimingExcess } from "../../../../../packages/motions/src/internal/posture-curves/prepareHumanKnotTimingExcess";
import { prepareHumanQuinticSegmentState } from "../../../../../packages/motions/src/internal/posture-curves/quintic/prepareHumanQuinticSegmentState";
import { prepareReadHumanKnotTimingState } from "../../../../../packages/motions/src/internal/posture-curves/prepareReadHumanKnotTimingState";

/** The grid's chord error, metres: toppra's `maxErrThreshold`. */
const PRECISION: number = 1e-4;

/**
 * The caller's requirement: a hundredth of a limit is the most a rate or an
 * acceleration may pass it by between gridpoints.
 */
const OVERSHOOT: number = 0.01;

/** The piece's limits: 2 m/s and 1 m/s², over 2 m. */
const LIMIT: IHumanKnotTimingLimit = { velocity: 2, acceleration: 1 };

/** Rounding of a quintic's derivatives and the time map, units of the bound. */
const ROUNDING: number = 1e-9;

/** Points a grid interval's curvature is sampled at, its ends included. */
const CURVATURE_POINTS: number = 33;

/** Points a grid interval is read at, its ends included. */
const CHECK_POINTS: number = 17;

/**
 * The most time the intervals left at the resolution floor may take together,
 * seconds: a thousandth of a 24 Hz frame, far under anything a viewer shows.
 */
const SUBFRAME: number = 1 / 24 / 1000;

/**
 * `HumanKnotTiming` keeps the limits between TOPP-RA's gridpoints to the
 * caller's `overshoot`. TOPP-RA (Pham and Pham 2018) holds the stage
 * constraints at every gridpoint; over a grid interval of length Δ the path
 * acceleration u is constant (`ConstAccel`), so the squared path velocity runs
 * linearly, x(s) = x_i + 2 u (s − s_i), and the coordinate's acceleration is
 * exactly f = q' u + q'' x, its squared speed h = q'² x. Between two gridpoints
 * a smooth function strays from the chord of its end values by at most Δ² / 8
 * times its greatest second derivative, f'' = 5 q''' u + q'''' x and h'' = 2
 * (q''² + q' q''') x + 8 q' q'' u; `HumanKnotTimingExcess` bounds that excess
 * in closed form, and the grid is bisected wherever it passes the overshoot, so
 * the bound holds on every interval of the returned grid above the resolution
 * floor (`floorHumanKnotTiming`).
 *
 * Scenarios, one rest-to-rest piece of 2 m under 2 m/s and 1 m/s² (it cannot
 * reach its rate, so the acceleration limit binds) at an overshoot of a
 * hundredth, each grid interval read at 17 instants through the timed reader:
 *
 * 1. At every gridpoint the acceleration is within 1 m/s² and the speed within 2
 *    m/s.
 * 2. At every read instant of an interval above the floor the acceleration is
 *    within 1.01 m/s² and the speed within 2.02 m/s: the requirement,
 *    guaranteed.
 * 3. On every interval the closed-form excess is no less than Δ² / 8 times the
 *    greatest |f''| and |h''| sampled at 33 points, and above the floor within
 *    the overshoot.
 * 4. The intervals left at the floor last a thousandth of a frame at most.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Explains interval excess certification and refinement down to the clock resolution floor.
 * @evidence contracts/development/testing.md#behavioral-verification Samples a two-metre timed trajectory at gridpoints and interior times and compares its bound to 33 sampled curvature values per interval.
 * @evidence contracts/development/testing.md#independent-expectations The independent Δ²/8 curvature bound checks every excess. Speed 2.02 and acceleration 1.01 define the admitted between-gridpoint ceiling.
 */
export function test_motions_posture_knot_timing_bound(): void {
  const timed: IHumanKnotTimingTimed = parametrizeHumanKnots({
    positions: [[0], [2]],
    segments: [LIMIT],
    precision: PRECISION,
    overshoot: OVERSHOOT,
  });
  const readState = prepareReadHumanKnotTimingState(timed);
  const g: number[] = timed.gridpoints;
  const x: number[] = timed.velocities.map((v: number): number => v * v);

  // f, h and their second derivatives at s on interval i.
  function read(i: number, s: number): number[] {
    const d: number[] = derivatives(timed, s);
    const d1: number = d[0]!;
    const d2: number = d[1]!;
    const d3: number = d[2]!;
    const d4: number = d[3]!;
    const u: number = timed.accelerations[i]!;
    const xs: number = x[i]! + 2 * u * (s - g[i]!);
    return [
      d1 * u + d2 * xs,
      d1 * d1 * xs,
      5 * d3 * u + d4 * xs,
      2 * (d2 * d2 + d1 * d3) * xs + 8 * d1 * d2 * u,
    ];
  }
  const intervals: number[] = g
    .slice(0, -1)
    .map((_: number, i: number): number => i);
  const least: number = floorHumanKnotTiming(timed.stations.at(-1)!);
  function floored(i: number): boolean {
    return (g[i + 1]! - g[i]!) / 2 < least;
  }

  // 1. The gridpoints.
  TestValidator.predicate(
    "within the limits at every gridpoint",
    intervals.every((i: number): boolean =>
      [read(i, g[i]!), read(i, g[i + 1]!)].every(
        (r: number[]): boolean =>
          Math.abs(r[0]!) <= LIMIT.acceleration + ROUNDING &&
          r[1]! <= LIMIT.velocity ** 2 + ROUNDING,
      ),
    ),
  );

  // 2. The requirement between them.
  TestValidator.predicate(
    "within the overshoot at every instant",
    intervals.every((i: number): boolean => {
      if (floored(i)) return true;
      const from: number = timed.times[i]!;
      const span: number = timed.times[i + 1]! - from;
      return Array.from(
        { length: CHECK_POINTS },
        (_: unknown, k: number): number =>
          from + (span * k) / (CHECK_POINTS - 1),
      ).every((t: number): boolean => {
        const state: IHumanQuinticSegmentState =
          readState(t);
        return (
          Math.abs(state.acceleration[0]!) <=
            LIMIT.acceleration * (1 + OVERSHOOT) + ROUNDING &&
          Math.abs(state.velocity[0]!) <=
            LIMIT.velocity * (1 + OVERSHOOT) + ROUNDING
        );
      });
    }),
  );

  // 3. The closed-form bound.
  TestValidator.predicate(
    "the closed-form excess bounds the sampled one and meets the overshoot",
    intervals.every((i: number): boolean => {
      const delta: number = g[i + 1]! - g[i]!;
      const samples: number[][] = Array.from(
        { length: CURVATURE_POINTS },
        (_: unknown, k: number): number[] =>
          read(i, g[i]! + (delta * k) / (CURVATURE_POINTS - 1)),
      );
      function curve(c: number): number {
        return Math.max(
          ...samples.map((r: number[]): number => Math.abs(r[c]!)),
        );
      }
      const bound: IHumanKnotTimingExcessExcess = prepareHumanKnotTimingExcess(
        timed.segments[0]!,
      )(g[i]!, g[i + 1]!)(x[i]!, x[i + 1]!, timed.accelerations[i]!);
      return (
        bound.acceleration >= ((delta * delta) / 8) * curve(2) - ROUNDING &&
        bound.speed >= ((delta * delta) / 8) * curve(3) - ROUNDING &&
        (floored(i) ||
          (bound.acceleration <= OVERSHOOT * LIMIT.acceleration &&
            bound.speed <= ((1 + OVERSHOOT) ** 2 - 1) * LIMIT.velocity ** 2))
      );
    }),
  );

  // 4. The floor's intervals.
  TestValidator.predicate(
    "the intervals at the floor last a sub-frame instant",
    intervals
      .filter(floored)
      .reduce(
        (sum: number, i: number): number =>
          sum + timed.times[i + 1]! - timed.times[i]!,
        0,
      ) <= SUBFRAME,
  );
}

/** The path's first four derivatives by s at a path parameter. */
function derivatives(timed: IHumanKnotTimingTimed, s: number): number[] {
  let j: number = 0;
  while (j + 1 < timed.segments.length && timed.stations[j + 1]! <= s) ++j;
  const segment: IHumanQuinticSegmentSegment = timed.segments[j]!;
  const local: number = s - timed.stations[j]!;
  const state: IHumanQuinticSegmentState =
    prepareHumanQuinticSegmentState(segment)(local);
  const b: readonly number[] = segment.coefficients[0]!;
  const T: number = segment.end;
  return [
    state.velocity[0]!,
    state.acceleration[0]!,
    state.jerk[0]!,
    (24 * b[4]! + 120 * b[5]! * Math.min(1, Math.max(0, local / T))) / T ** 4,
  ];
}
