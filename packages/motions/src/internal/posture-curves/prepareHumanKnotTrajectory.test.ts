import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanKnot } from "./IHumanKnot";
import type { IHumanKnotTimingLimit } from "./IHumanKnotTimingLimit";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "./IPrepareHumanKnotTrajectoryTrajectory";
import { parametrizeHumanKnots } from "./parametrizeHumanKnots";
import { prepareHumanKnotTrajectory } from "./prepareHumanKnotTrajectory";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";

test("prepares absolute knot arrivals separated by zero-velocity dwells", () => {
  const trajectory: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [
      { position: [1], dwell: 0.5 },
      { position: [9], dwell: 0.5 },
      { position: [5], dwell: 0.25 },
    ],
    { kind: "fixed", times: [3, 5, 7] },
  );
  assert.equal(trajectory.start, 3);
  assert.equal(trajectory.end, 7.25);

  // A rest-to-rest move is halfway complete at its midpoint. The
  // maximum derivative is 15/8 of distance over duration.
  assert.deepEqual([6.25, 3.25, 4.25, 5.25, 8, 2, 6.25].map(trajectory.position), [
    [7],
    [1],
    [5],
    [9],
    [5],
    [1],
    [7],
  ]);
  assert.deepEqual(trajectory.state(4.25).velocity, [10]);
  assert.deepEqual(trajectory.state(6.25).velocity, [-5]);
  assert.deepEqual(trajectory.state(5.25), {
    position: [9],
    velocity: [0],
    acceleration: [0],
    jerk: [0],
  });
});

test("keeps a single fixed move's normalized coefficients and independent readers", () => {
  const original: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [{ position: [1], dwell: 0 }, { position: [5], dwell: 0 }],
    { kind: "fixed", times: [0, 2] },
  );
  const updated: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [{ position: [1], dwell: 0 }, { position: [9], dwell: 0 }],
    { kind: "fixed", times: [0, 2] },
  );
  assert.deepEqual(original.quintics, [
    { end: 2, coefficients: [[1, 0, 0, 40, -60, 24]] },
  ]);
  assert.deepEqual(original.position(0.5), [181 / 128]);
  assert.deepEqual(updated.position(1), [5]);
  assert.deepEqual(original.position(1), [3]);
});

test("reads an optimally timed trajectory with a hold alike in any order and on a fresh preparation", () => {
  function prepare(): IPrepareHumanKnotTrajectoryTrajectory {
    return prepareHumanKnotTrajectory(
      [
        { position: [0, 0], dwell: 0 },
        { position: [1, 0.5], dwell: 0.3 },
        { position: [1.5, -0.2], dwell: 0 },
      ],
      {
        kind: "optimal",
        segments: [
          { velocity: 1, acceleration: 2 },
          { velocity: 0.8, acceleration: 1 },
        ],
        precision: 1e-4,
        overshoot: 0.01,
      },
    );
  }
  const first: IPrepareHumanKnotTrajectoryTrajectory = prepare();
  const again: IPrepareHumanKnotTrajectoryTrajectory = prepare();
  const ascending: number[] = Array.from(
    { length: 61 },
    (_: unknown, i: number): number => i / 20,
  );
  // Each read is a function of its second alone, so a scrambled and a
  // repeated order return the ascending reads bit for bit.
  const scrambled: number[] = ascending.map(
    (_: number, i: number): number => ascending[(i * 37) % ascending.length]!,
  );
  const position: Map<number, number[]> = new Map<number, number[]>(
    ascending.map((t: number): [number, number[]] => [t, first.position(t)]),
  );
  const velocity: Map<number, number[]> = new Map<number, number[]>(
    ascending.map((t: number): [number, number[]] => [t, first.state(t).velocity]),
  );
  for (const t of [...scrambled, ...scrambled]) {
    assert.deepEqual(again.position(t), position.get(t));
    assert.deepEqual(again.state(t).velocity, velocity.get(t));
    assert.deepEqual(first.position(t), position.get(t));
  }
  assert.equal(first.end, again.end);
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

test("holds a first dwell, then follows the whole piece's rest-to-rest quintic", () => {
  // Arrivals 0, 1.5 and 2.5 with a half-second hold at the first: the piece
  // leaves at 0.5 and its middle knot lies on the whole piece's quintic,
  // 2(10τ³ − 15τ⁴ + 6τ⁵) on τ = (s − 0.5)/2; at 1 s, τ = ¼: 0.20703125.
  const trajectory: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [
      { position: [0], dwell: 0.5 },
      { position: [1], dwell: 0 },
      { position: [2], dwell: 0 },
    ],
    { kind: "fixed", times: [0, 1.5, 2.5] },
  );
  assert.equal(trajectory.start, 0);
  assert.equal(trajectory.end, 2.5);
  assert.equal(trajectory.position(-1)[0], 0);
  assert.equal(trajectory.position(0.25)[0], 0);
  assert.equal(trajectory.state(0.25).velocity[0], 0);
  near(trajectory.position(1)[0]!, 0.20703125);
  near(trajectory.state(1.5).position[0]!, 1);
  near(trajectory.state(1.5).velocity[0]!, (15 / 8) * (2 / 2));
  assert.equal(trajectory.position(9)[0], 2);
  assert.equal(trajectory.state(9).velocity[0], 0);
});

test("parts two rest-to-rest pieces at an interior hold", () => {
  const held: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [
      { position: [0], dwell: 0 },
      { position: [0.5], dwell: 0 },
      { position: [1], dwell: 0.25 },
      { position: [1.5], dwell: 0 },
      { position: [2], dwell: 0 },
    ],
    { kind: "fixed", times: [0, 0.5, 1, 1.75, 2.25] },
  );
  near(held.position(0.5)[0]!, 0.5);
  near(held.state(0.5).velocity[0]!, 1.875);
  assert.equal(held.position(1.1)[0], 1);
  near(held.position(1.75)[0]!, 1.5);
  near(held.state(1.75).velocity[0]!, 1.875);
  assert.equal(held.end, 2.25);
});

test("peaks at a symmetric via point at rest", () => {
  const via: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [
      { position: [0], dwell: 0 },
      { position: [1], dwell: 0 },
      { position: [0], dwell: 0 },
    ],
    { kind: "fixed", times: [0, 1, 2] },
  );
  near(via.position(1)[0]!, 1);
  near(via.state(1).velocity[0]!, 0);
  near(via.position(0.5)[0]!, via.position(1.5)[0]!);
});

test("times two optimal pieces around a hold between bang-bang and minimum-jerk", () => {
  // Under 1 m/s² alone a unit rest-to-rest piece takes from bang-bang's 2 s
  // to the minimum-jerk timing's √(10/√3) s.
  const limit: IHumanKnotTimingLimit = { velocity: 1e3, acceleration: 1 };
  const timed: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [
      { position: [0], dwell: 0 },
      { position: [1], dwell: 0.4 },
      { position: [0], dwell: 0 },
    ],
    { kind: "optimal", segments: [limit, limit], precision: 1e-4, overshoot: 0.01 },
  );
  assert.ok(timed.end >= 4.4);
  assert.ok(timed.end <= 0.4 + 2 * Math.sqrt(10 / Math.sqrt(3)));
  assert.equal(timed.position(timed.end / 2)[0], 1);
  assert.equal(timed.state(timed.end / 2).velocity[0], 0);
});

test("leaves one continuous quintic between end dwells", () => {
  const ends: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [
      { position: [0], dwell: 0.5 },
      { position: [1], dwell: 0 },
      { position: [2], dwell: 0.25 },
    ],
    { kind: "fixed", times: [0, 1.25, 2] },
  );
  assert.equal(ends.start, 0);
  near(ends.position(0.25)[0]!, 0);
  near(ends.state(0.25).velocity[0]!, 0);
  near(ends.state(1.25).position[0]!, 1);
  near(ends.state(1.25).velocity[0]!, (15 / 8) * (2 / 1.5));
  near(ends.position(2.125)[0]!, 2);
  near(ends.state(2.125).velocity[0]!, 0);
  assert.equal(ends.end, 2.25);
});

test("holds one knot at rest before, at and after its key", () => {
  const single: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory([{ position: [7], dwell: 0 }], {
    kind: "fixed",
    times: [3],
  });
  assert.equal(single.start, 3);
  assert.equal(single.end, 3);
  for (const t of [2, 3, 4]) {
    near(single.state(t).position[0]!, 7);
    near(single.state(t).velocity[0]!, 0);
  }
});

test("times each piece by TOPP-RA within its limits around a hold", () => {
  // Knots 0, 1 and 3, the middle held 0.5 s (Pham and Pham 2018). The first
  // piece reaches its rate: no faster than d/v + v/a = 2 s; the second
  // cannot: no faster than 2√(d/a) = 2√2 s.
  const segments: IHumanKnotTimingLimit[] = [
    { velocity: 1, acceleration: 1 },
    { velocity: 2, acceleration: 1 },
  ];
  const overshoot: number = 0.01;
  const trajectory: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(
    [
      { position: [0], dwell: 0 },
      { position: [1], dwell: 0.5 },
      { position: [3], dwell: 0 },
    ],
    { kind: "optimal", segments, precision: 1e-4, overshoot },
  );
  function piece(from: number, to: number, k: number): number {
    return parametrizeHumanKnots({
      positions: [[from], [to]],
      segments: [segments[k]!],
      precision: 1e-4,
      overshoot,
    }).end;
  }
  const first: number = piece(0, 1, 0);
  const second: number = piece(1, 3, 1);
  assert.equal(trajectory.start, 0);
  assert.equal(trajectory.end, first + 0.5 + second);
  assert.ok(first >= 2 - 1e-9);
  assert.ok(second >= 2 * Math.SQRT2 - 1e-9);
  for (const [t, at] of [
    [first + 0.25, 1],
    [-1, 0],
    [trajectory.end + 1, 3],
  ] as const)
    assert.deepEqual(trajectory.state(t), {
      position: [at],
      velocity: [0],
      acceleration: [0],
      jerk: trajectory.state(t).jerk,
    });
  // The read velocity is the read position's rate: a 1 µs central
  // difference's truncation and rounding stay far below 1e-4.
  const h: number = 1e-6;
  for (let k: number = 1; k * 0.01 < trajectory.end; ++k) {
    const t: number = k * 0.01;
    const state: IHumanQuinticSegmentState = trajectory.state(t);
    assert.ok(
      Math.abs(
        (trajectory.position(t + h)[0]! - trajectory.position(t - h)[0]!) / (2 * h) -
          state.velocity[0]!,
      ) <= 1e-4,
    );
    const limit: IHumanKnotTimingLimit = t < first ? segments[0]! : segments[1]!;
    assert.ok(Math.abs(state.velocity[0]!) <= limit.velocity * (1 + overshoot));
    assert.ok(Math.abs(state.acceleration[0]!) <= limit.acceleration * (1 + overshoot));
  }
});

test("binds a knot's own limit at the knot", () => {
  const line: IHumanKnot[] = [0, 1, 2].map((p: number): IHumanKnot => ({ position: [p], dwell: 0 }));
  const segments: IHumanKnotTimingLimit[] = [
    { velocity: 1, acceleration: 1 },
    { velocity: 1, acceleration: 1 },
  ];
  const free: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(line, {
    kind: "optimal",
    segments,
    precision: 1e-4,
    overshoot: 0.01,
  });
  const slowed: IPrepareHumanKnotTrajectoryTrajectory = prepareHumanKnotTrajectory(line, {
    kind: "optimal",
    segments,
    knots: [null, { velocity: 0.5, acceleration: 1 }, null],
    precision: 1e-4,
    overshoot: 0.01,
  });
  // The middle knot's crossing, to 1e-9 s; the speed changes by about its
  // acceleration times that there, far under 1e-6.
  let low: number = 0;
  let high: number = slowed.end;
  while (high - low > 1e-9) {
    const middle: number = (low + high) / 2;
    if (slowed.position(middle)[0]! < 1) low = middle;
    else high = middle;
  }
  assert.ok(Math.abs(slowed.state(low).velocity[0]!) <= 0.5 + 1e-6);
  assert.ok(slowed.end > free.end);
});
