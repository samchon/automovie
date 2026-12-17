
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IPrepareHumanAdaptiveKnotsKnots } from "./IPrepareHumanAdaptiveKnotsKnots";
import type { PrepareHumanAdaptiveKnotsTolerance } from "./PrepareHumanAdaptiveKnotsTolerance";
import { prepareHumanAdaptiveKnots } from "./prepareHumanAdaptiveKnots";

// AutoKnots (Vitenti et al. 2024, arXiv:2412.13423): six uniform knots, then
// each unconverged sub-interval's midpoint made a knot and judged by the
// midpoint and Simpson criteria.

test("converges a constant on the first sweep: six knots and five midpoints", () => {
  let calls: number = 0;
  const flat: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: 0,
    end: 1,
    evaluate: (): readonly number[] => {
      ++calls;
      return [2];
    },
    tolerance: { kind: "relative", relative: 1e-8, scale: 0 },
  });
  assert.equal(flat.times.length, 11);
  assert.equal(calls, 11);
});

test("makes every evaluation of a sine an ascending knot the trajectory passes", () => {
  let calls: number = 0;
  const sine: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: 0,
    end: Math.PI,
    evaluate: (t: number): readonly number[] => {
      ++calls;
      return [Math.sin(t)];
    },
    tolerance: { kind: "absolute", absolute: 1e-4 },
  });
  assert.equal(calls, sine.times.length);
  assert.ok(sine.times.length > 11);
  sine.times.forEach((t: number, i: number): void => {
    if (i > 0) assert.ok(t > sine.times[i - 1]!);
    assert.ok(Math.abs(sine.trajectory.position(t)[0]! - sine.values[i]![0]!) < 1e-12);
  });
});

test("stops at the knot cap", () => {
  const capped: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: 0,
    end: Math.PI,
    evaluate: (t: number): readonly number[] => [Math.sin(t)],
    tolerance: { kind: "absolute", absolute: 1e-9 },
    maxKnots: 40,
  });
  assert.ok(capped.times.length <= 40);
});

test("places a declared event once even when the cap prevents any sweep", () => {
  // 0.27 lies on neither the six-point grid nor a midpoint; repeated and
  // outside events are dropped.
  const event: number = 0.27;
  const branch: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: 0,
    end: 1,
    evaluate: (t: number): readonly number[] => [Math.abs(t - event)],
    tolerance: { kind: "absolute", absolute: 1e-4 },
    requiredTimes: [event, event, -1, 2],
    maxKnots: 7,
  });
  assert.deepEqual([...branch.times], [0, 0.2, event, 0.4, 0.6, 0.8, 1]);
  assert.ok(Math.abs(branch.trajectory.position(event)[0]!) <= Number.EPSILON);
});

test("coalesces generated ankle and bearing times while preserving authored events", () => {
  const ankle = 0.8;
  const bearing = ankle + Number.EPSILON / 2;
  const props = {
    start: 0, end: 1,
    requiredTimes: [ankle, bearing],
    tolerance: { kind: "absolute" as const, absolute: 1e-4 },
    evaluate: (time: number) => [time],
    maxKnots: 7,
  };
  const authored = prepareHumanAdaptiveKnots(props);
  assert.ok(authored.times.includes(ankle) && authored.times.includes(bearing));
  const generated = prepareHumanAdaptiveKnots({ ...props, generatedTimes: true });
  assert.deepEqual([...generated.times], [0, 0.2, 0.4, 0.6, 0.8, 1]);
});

test("keeps adjacent binary64 ends as its only knots without reevaluating", () => {
  const start: number = 1;
  const end: number = start + Number.EPSILON;
  const evaluated: number[] = [];
  const narrow: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start,
    end,
    evaluate: (seconds: number): readonly number[] => {
      evaluated.push(seconds);
      return [seconds === start ? 0 : 1];
    },
    tolerance: { kind: "absolute", absolute: 1e-4 },
  });
  assert.deepEqual([...narrow.times], [start, end]);
  assert.deepEqual(
    [end, start, end].map((t: number): number => narrow.trajectory.position(t)[0]!),
    [1, 0, 1],
  );
  assert.deepEqual(evaluated, [start, end]);
});

const SPAN = { start: 1.47, end: 5.16 } as const;
const MILLIMETRE: PrepareHumanAdaptiveKnotsTolerance = {
  kind: "absolute",
  absolute: 0.001,
};
/** Half a 60 fps frame. */
const FINEST: number = 1 / 120;

test("stops refining a reading that jumps at the finest width", () => {
  // A reading flipping 5 mm every microsecond, as a solve flipping between
  // two arm branches does: no spacing above a microsecond meets the
  // millimetre, so only the bound ends the refinement.
  let evaluated: number = 0;
  const flipped: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    ...SPAN,
    evaluate: (seconds: number): readonly number[] => {
      ++evaluated;
      return [
        0.1 * Math.sin(seconds) + (Math.floor(seconds * 1e6) % 2 === 0 ? 0 : 0.005),
      ];
    },
    tolerance: MILLIMETRE,
    finest: FINEST,
  });
  assert.equal(evaluated, flipped.times.length);
  // Halving rounds each width by a few ulps of the span.
  flipped.times
    .slice(1)
    .forEach((t: number, i: number): void =>
      assert.ok(t - flipped.times[i]! >= FINEST - 1e-12),
    );
});

test("keeps every knot of a span that converges coarser than the finest width", () => {
  function smooth(seconds: number): readonly number[] {
    return [0.1 * Math.sin(seconds), 0.05 * Math.cos(2 * seconds)];
  }
  const free: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({ ...SPAN, evaluate: smooth, tolerance: MILLIMETRE });
  const bounded: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    ...SPAN,
    evaluate: smooth,
    tolerance: MILLIMETRE,
    finest: FINEST,
  });
  assert.deepEqual([...bounded.times], [...free.times]);
});

test("only adds knots when it refines", () => {
  function step(t: number): readonly number[] {
    return [Math.tanh(20 * (t - 0.3))];
  }
  const plain: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: 0,
    end: 1,
    evaluate: step,
    tolerance: { kind: "absolute", absolute: 1e-3 },
    refine: 0,
  });
  const refined: IPrepareHumanAdaptiveKnotsKnots = prepareHumanAdaptiveKnots({
    start: 0,
    end: 1,
    evaluate: step,
    tolerance: { kind: "absolute", absolute: 1e-3 },
    refine: 1,
  });
  for (const t of plain.times) assert.ok(refined.times.includes(t), `${t} dropped`);
});
