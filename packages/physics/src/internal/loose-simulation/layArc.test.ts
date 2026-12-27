import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layArc } from "./layArc";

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

test("layArc matches exact arc geometry within 4*EPSILON*whole across aspect ratios and unit scales", (): void => {
  const ratios: readonly number[] = [0, 0.001, 0.05, 0.25, 0.5, 0.9, 0.99, 0.9999, 0.999999, 1];
  for (const whole of [0.01, 1, 100]) {
    const limit: number = 4 * Number.EPSILON * whole;
    for (const ratio of ratios) {
      const apart: number = ratio * whole;
      const expected = referenceArc(whole, apart);
      const arc = layArc(whole, apart);
      // Endpoints and interior samples, plus symmetry check.
      for (const share of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
        const way: number = share * whole;
        const [along, deep] = arc(way);
        const [expAlong, expDeep] = expected(way);
        assert.ok(
          Math.abs(along - expAlong) <= limit,
          `whole=${whole}, ratio=${ratio}, share=${share}: along diff ${Math.abs(along - expAlong)} > ${limit}`,
        );
        assert.ok(
          Math.abs(deep - expDeep) <= limit,
          `whole=${whole}, ratio=${ratio}, share=${share}: deep diff ${Math.abs(deep - expDeep)} > ${limit}`,
        );
        // Mirror symmetry across midpoint.
        const [mirrorAlong, mirrorDeep] = arc(whole - way);
        assert.ok(
          Math.abs(along + mirrorAlong - apart) <= limit,
          `symmetry along miss at ratio=${ratio}, share=${share}`,
        );
        assert.ok(
          Math.abs(deep - mirrorDeep) <= limit,
          `symmetry deep miss at ratio=${ratio}, share=${share}`,
        );
      }
      // Exact chord endpoints.
      const [startAlong, startDeep] = arc(0);
      const [endAlong, endDeep] = arc(whole);
      assert.ok(Math.abs(startAlong) <= limit && Math.abs(startDeep) <= limit);
      assert.ok(Math.abs(endAlong - apart) <= limit && Math.abs(endDeep) <= limit);
    }
  }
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
