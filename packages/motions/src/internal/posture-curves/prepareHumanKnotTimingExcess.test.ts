import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { floorHumanKnotTiming } from "../floor-support/floorHumanKnotTiming";
import type { IHumanKnotTimingExcessExcess } from "./IHumanKnotTimingExcessExcess";
import type { IHumanKnotTimingTimed } from "./IHumanKnotTimingTimed";
import { parametrizeHumanKnots } from "./parametrizeHumanKnots";
import { prepareHumanKnotTimingExcess } from "./prepareHumanKnotTimingExcess";
import type { IHumanQuinticSegmentSegment } from "./quintic/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";
import { prepareHumanQuinticSegmentState } from "./quintic/prepareHumanQuinticSegmentState";

/** The caller's overshoot past a limit between TOPP-RA's gridpoints. */
const OVERSHOOT: number = 0.01;

/** Rounding of a quintic's derivatives and the time map, units of the bound. */
const ROUNDING: number = 1e-9;

/** Points a grid interval's curvature is sampled at, its ends included. */
const CURVATURE_POINTS: number = 33;

test("bounds the sampled chord excess on every TOPP-RA interval and meets the overshoot above the floor", () => {
  // One rest-to-rest piece of 2 m under 2 m/s and 1 m/s². Over an interval
  // the path acceleration u is constant, so x = ṡ² runs linearly and the
  // coordinate's acceleration f = q' u + q'' x and squared speed h = q'² x
  // stray from their chords by at most Δ² / 8 times |f''| = |5 q''' u + q'''' x|
  // and |h''| = |2 (q''² + q' q''') x + 8 q' q'' u| (Pham and Pham 2018).
  const timed: IHumanKnotTimingTimed = parametrizeHumanKnots({
    positions: [[0], [2]],
    segments: [{ velocity: 2, acceleration: 1 }],
    precision: 1e-4,
    overshoot: OVERSHOOT,
  });
  const segment: IHumanQuinticSegmentSegment = timed.segments[0]!;
  const stateAt: (s: number) => IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(segment);
  const b: readonly number[] = segment.coefficients[0]!;
  const g: number[] = timed.gridpoints;
  const x: number[] = timed.velocities.map((v: number): number => v * v);
  const least: number = floorHumanKnotTiming(timed.stations.at(-1)!);
  const excess: (a: number, b: number) => (xa: number, xb: number, u: number) => IHumanKnotTimingExcessExcess =
    prepareHumanKnotTimingExcess(segment);
  for (let i: number = 0; i + 1 < g.length; ++i) {
    const delta: number = g[i + 1]! - g[i]!;
    const u: number = timed.accelerations[i]!;
    let f2: number = 0;
    let h2: number = 0;
    for (let k: number = 0; k < CURVATURE_POINTS; ++k) {
      const s: number = g[i]! + (delta * k) / (CURVATURE_POINTS - 1);
      const state: IHumanQuinticSegmentState = stateAt(s);
      const d1: number = state.velocity[0]!;
      const d2: number = state.acceleration[0]!;
      const d3: number = state.jerk[0]!;
      const d4: number =
        (24 * b[4]! + 120 * b[5]! * Math.min(1, Math.max(0, s / segment.end))) / segment.end ** 4;
      const xs: number = x[i]! + 2 * u * (s - g[i]!);
      f2 = Math.max(f2, Math.abs(5 * d3 * u + d4 * xs));
      h2 = Math.max(h2, Math.abs(2 * (d2 * d2 + d1 * d3) * xs + 8 * d1 * d2 * u));
    }
    const bound: IHumanKnotTimingExcessExcess = excess(g[i]!, g[i + 1]!)(x[i]!, x[i + 1]!, u);
    const chord: number = (delta * delta) / 8;
    assert.ok(bound.acceleration >= chord * f2 - ROUNDING, `acceleration on ${i}`);
    assert.ok(bound.speed >= chord * h2 - ROUNDING, `speed on ${i}`);
    if (delta / 2 < least) continue;
    assert.ok(bound.acceleration <= OVERSHOOT * 1, `acceleration overshoot on ${i}`);
    assert.ok(bound.speed <= ((1 + OVERSHOOT) ** 2 - 1) * 2 ** 2, `speed overshoot on ${i}`);
  }
});
