import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layArc } from "./layArc";

const { writeSineCosine } = AutoMovieGeometryBinary64Operations;

/** Relative 2D position error normalized by nonzero local arc extent `whole` (never world origin). */
function relativeArcPositionError(
  actual: readonly [number, number],
  expected: readonly [number, number],
  whole: number,
): number {
  const dx: number = actual[0] - expected[0];
  const dy: number = actual[1] - expected[1];
  return Math.sqrt(dx * dx + dy * dy) / whole;
}

/** Policy pass predicate: position/size error <= 0.5% inclusive relative to local extent. */
const POSITION_LIMIT: number = 0.005;
const passesPositionPolicy = (relError: number): boolean => relError <= POSITION_LIMIT;

/** Independent exact circular-arc reference using half-angle identities to avoid cancellation. */
function referenceArc(
  whole: number,
  apart: number,
): (way: number) => readonly [along: number, deep: number] {
  if (apart >= whole) return (way) => [(way * apart) / whole, 0];
  let high: number;
  if (apart <= 0) {
    high = Math.PI;
  } else {
    const deficit: number = (whole - apart) / whole;
    let low: number = 0;
    high = Math.PI;
    for (let turn: number = 0; turn < 60; ++turn) {
      const m: number = (low + high) / 2;
      const lhs: number = m < 0.08
        ? m * m * (
            -1 / 6 + m * m * (
              1 / 120 + m * m * (
                -1 / 5040 + m * m * (1 / 362_880 - (m * m) / 39_916_800)
              )
            )
          ) + deficit
        : Math3.sin(m) * whole - apart * m;
      if (lhs > 0) low = m;
      else high = m;
    }
  }
  const radius: number = whole / (2 * high);
  return (way) => {
    const u: number = way / (2 * radius);
    const v: number = high - u;
    return [
      2 * radius * Math3.sin(u) * Math3.cos(v),
      2 * radius * Math3.sin(u) * Math3.sin(v),
    ];
  };
}

test("layArc stays within <= 0.5% relative position error of local arc extent whole with 1 setup trig call and nonzero approximation", (): void => {
  // Discriminating boundary controls for the <= 0.5% inclusive position policy (below, at, above).
  assert.equal(passesPositionPolicy(0.0049), true);
  assert.equal(passesPositionPolicy(0.005), true);
  assert.equal(passesPositionPolicy(0.0051), false);

  const ratios: readonly number[] = [0, 0.001, 0.05, 0.25, 0.5, 0.9, 0.99, 0.9999, 0.999999, 1];
  let maxObservedRelErr: number = 0;
  for (const whole of [0.01, 1, 100]) {
    for (const ratio of ratios) {
      const apart: number = ratio * whole;
      const expected = referenceArc(whole, apart);
      let setupTrigCalls: number = 0;
      const countedTrig: typeof writeSineCosine = (angle, out, offset) => {
        ++setupTrigCalls;
        writeSineCosine(angle, out, offset);
      };
      const arc = layArc(whole, apart, countedTrig);
      // Closed-form half-angle eliminates iterative Newton trig probes: 0 calls for taut, exactly 1 for curved (vs 5-7 before).
      const expectedSetupCalls: number = apart >= whole ? 0 : 1;
      assert.equal(
        setupTrigCalls,
        expectedSetupCalls,
        `ratio=${ratio}: expected ${expectedSetupCalls} setup trig calls, got ${setupTrigCalls}`,
      );
      const endPoint = arc(whole);
      // Endpoints and interior samples, plus exact mirror symmetry.
      for (const share of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
        const way: number = share * whole;
        const actual = arc(way);
        const exp = expected(way);
        const relErr: number = relativeArcPositionError(actual, exp, whole);
        if (relErr > maxObservedRelErr) maxObservedRelErr = relErr;
        assert.ok(
          passesPositionPolicy(relErr),
          `whole=${whole}, ratio=${ratio}, share=${share}: relErr=${relErr} > ${POSITION_LIMIT}`,
        );
        // Exact mirror symmetry of the circular arc across midpoint.
        const mirror = arc(whole - way);
        assert.ok(
          Math.abs(actual[0] + mirror[0] - endPoint[0]) <= 8 * Number.EPSILON * whole,
          `symmetry along miss at ratio=${ratio}, share=${share}`,
        );
        assert.ok(
          Math.abs(actual[1] - mirror[1]) <= 8 * Number.EPSILON * whole,
          `symmetry deep miss at ratio=${ratio}, share=${share}`,
        );
      }
      // Exact start point at way = 0.
      const startPt = arc(0);
      assert.ok(Math.abs(startPt[0]) <= 4 * Number.EPSILON * whole);
      assert.ok(Math.abs(startPt[1]) <= 4 * Number.EPSILON * whole);
    }
  }
  // Nonzero approximation control: proves the closed-form polynomial is active rather than 60-round exact root finding.
  assert.ok(
    maxObservedRelErr > 1e-5 && maxObservedRelErr <= POSITION_LIMIT,
    `expected nonzero approximation in (1e-5, 0.005], got ${maxObservedRelErr}`,
  );
});

test("layArc preserves boundary shapes and bit-identical interleaved sampling across independent closures", (): void => {
  // Taut chord (apart >= whole) lies exactly on the chord with zero sag.
  const flat = layArc(2, 2);
  assert.deepEqual(flat(0), [0, 0]);
  assert.deepEqual(flat(0.5), [0.5, 0]);
  assert.deepEqual(flat(2), [2, 0]);

  // Closed circle (apart === 0) peaks at diameter whole / pi at midpoint.
  const loop = layArc(2, 0);
  const [midAlong, midDeep] = loop(1);
  assert.ok(Math.abs(midAlong) <= 4 * Number.EPSILON * 2);
  assert.ok(Math.abs(midDeep - 2 / Math.PI) <= 4 * Number.EPSILON * 2);

  // Interleaved forward, backward, and repeated reads across two closures match bit-for-bit.
  const arcA = layArc(3, 1.5);
  const arcB = layArc(5, 4.5);
  const samplesA: readonly (readonly [number, number])[] = [0.2, 1.5, 2.7].map(
    (w) => arcA(w),
  );
  const samplesB: readonly (readonly [number, number])[] = [0.5, 2.5, 4.2].map(
    (w) => arcB(w),
  );
  for (let i: number = 2; i >= 0; --i) {
    const againB = arcB([0.5, 2.5, 4.2][i]!);
    const againA = arcA([0.2, 1.5, 2.7][i]!);
    assert.ok(Object.is(againA[0], samplesA[i]![0]) && Object.is(againA[1], samplesA[i]![1]));
    assert.ok(Object.is(againB[0], samplesB[i]![0]) && Object.is(againB[1], samplesB[i]![1]));
  }
});
