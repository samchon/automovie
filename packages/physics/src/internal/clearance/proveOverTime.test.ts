import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

const POINT: AutoMoviePhysicsClearanceProof.IBall = { centre: { x: 0, y: 0, z: 0 }, radius: 0 };
const [SLACK, RESOLUTION] = [0.001, 0.001] as const;

/** Exercise the same ordered query through fresh and shared public proofs. */
function compareProofs(bodies: AutoMoviePhysicsClearanceProof.IProps["bodies"]) {
  const shared = AutoMoviePhysicsClearanceProof.prepare()(bodies);
  return (asked: AutoMoviePhysicsClearanceProof.IAsked) => {
    function run(prove: AutoMoviePhysicsClearanceProof.Prove) {
      const times: number[] = [];
      const result = prove({
        ...asked,
        place: (at, out) => {
          times.push(at[0]!);
          asked.place(at, out);
        },
      });
      assert.ok(result.success);
      assert.ok(times.length <= asked.most);
      return { rows: result.value, times };
    }
    const actual = run(shared);
    assert.deepEqual(actual, run((input) => AutoMoviePhysicsClearanceProof.prove({ bodies, ...input })));
    return actual;
  };
}

const rotation = { x: 0, y: 0, z: 0, w: 1 };
function sphere(x: number, y: number, radius = 0.125): IAutoMovieRigSolid {
  return { kind: "sphere", id: "ball", material: "steel", radius,
    transform: { position: { x, y, z: 0 }, rotation } };
}

test("ordered sphere proofs bracket exact squared gaps with either carrier and orientation", () => {
  const next = (v: number) => AutoMovieGeometryMath.adjacentFloat64(v, true);
  const prev = (v: number) => AutoMovieGeometryMath.adjacentFloat64(v, false);
  // The entire slack and all coordinates are integral on this grid.
  const fixed = (v: number): bigint => BigInt(v * 2 ** 115);
  const slack = 1e-18;
  for (const [a, x, y, radius, low, high] of [
    [0, 0.712, 0, 0.1, prev(0.512), 0.512],
    [2 ** -54, 1, 0, 0.125, prev(0.75), 0.75],
    [-(2 ** -53), 1, 0, 0.125, next(0.75), next(0.75)],
    [0, 1, 0, 0.125, 0.75, 0.75],
    [0, 1, 1, 0.125, prev(Math.SQRT2 - 0.25), Math.SQRT2 - 0.25],
    [0, 2, 3, 0.125, Math.sqrt(13) - 0.25, next(Math.sqrt(13) - 0.25)],
    [0, 3, 4, 0.125, 4.75, 4.75],
  ] as const) {
    const dx = fixed(x) - fixed(a), dy = fixed(y);
    const side = (gap: number, allowance = 0) => {
      const span = fixed(gap) + 2n * fixed(radius) - fixed(allowance);
      return dx * dx + dy * dy - span * span;
    };
    assert.ok(low === high ? side(low) === 0n : side(low) > 0n && side(high) < 0n);
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphere(a, 0, radius), sphere(x, y, radius)].map((solid) => ({
        parent: -1, line: null, solids: [solid],
      })),
    });
    assert.ok(prepared.success);
    const check = compareProofs(prepared.value);
    for (const shift of [0, 2 ** 54, 0]) {
      for (const gap of new Set([prev(low), low, high, next(high)])) {
        const { rows, times } = check({
          pairs: [0, 1].map((i) => ({ type: "apart", a: i, b: 1 - i, gap })),
          domain: [{ from: 0, to: 0 }], slack, most: 8, until: "whole",
          resolution: Float64Array.of(1e-4), vary: (_, __, out) => out.fill(0),
          place: (_, out) => out.set([shift, shift, 0, 0, 0, 0, 1, shift, shift, 0, 0, 0, 0, 1]),
        });
        assert.deepEqual(times, [0]);
        assert.deepEqual(rows.map((r) => r.pair), [0, 1]);
        for (const row of rows) {
          assert.equal(row.type, side(gap, slack) >= 0n ? "clear" : "below");
          assert.equal(row.least, low);
          if (row.type === "clear") assert.deepEqual(row.spans, []);
          else {
            assert.equal(row.spans.length, 1);
            const span = row.spans[0]!;
            assert.deepEqual(span.from, Float64Array.of(0));
            assert.deepEqual(span.to, span.from);
            assert.equal(span.least, low);
            assert.equal(span.worst!.distance, high);
            assert.equal(span.worst!.gapUpperBound, high);
            assert.equal(!!span.worst!.gapUpperBoundExclusive, side(high) < 0n);
            assert.deepEqual(span.worst!.at, span.from);
          }
        }
        if (side(gap, slack) < 0n) {
          const [one, other] = rows.map((r) => r.spans[0]!.worst!);
          assert.deepEqual(one!.pointA, other!.pointB);
          assert.deepEqual(one!.pointB, other!.pointA);
        }
      }
    }
  }
});

test("only stationary exclusive equality certifies a full opening in both orders", () => {
  for (const extra of [0, 2 ** -55]) {
    const bodies = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphere(0, 0, 0.875), sphere(2, 0, 0.125 + extra)].map((solid) => ({
        parent: -1, line: null, solids: [solid],
      })),
    });
    assert.ok(bodies.success);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(bodies.value);
    for (const travel of [0, 4, 0]) {
      const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
        ask, pairs: [{ a: 1, b: 0 }, { a: 0, b: 1 }], gap: 1,
        domain: { from: 0, to: 1 }, slacks: [1 / 1024], resolution: 1 / 64, most: () => 2,
        place: (_, out) => out.set([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]),
        vary: ([a], [b], out) => { out.fill(0); out[3] = travel * (b! - a!); },
      });
      const rows = [0, 1];
      assert.deepEqual(pieces.blocked.map(({ start, end, pair }) => [start, end, pair]),
        extra && !travel ? rows.map((pair) => [0, 1, pair]) : []);
      assert.deepEqual((pieces.points ?? []).map(({ start, end, pair, worst }) =>
        [start, end, pair, worst.gapUpperBound, worst.gapUpperBoundExclusive]),
      extra && travel ? rows.map((pair) => [0, 0, pair, 1, true]) : []);
      assert.deepEqual(pieces.undecided, travel
        ? rows.map((pair) => ({ start: 0, end: 1, pair, reason: "budget" })) : []);
    }
  }
});
test("strict projected shortfalls survive stationary copies, box proofs and opening cutoffs", () => {
  const tick = 2 ** -55;
  for (const shift of [0, tick]) {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphere(0, 0, 0.875), sphere(2, 0, 0.125 + shift)].map((solid) => ({
        parent: -1, line: null, solids: [solid],
      })),
    });
    assert.ok(prepared.success);
    const check = compareProofs(prepared.value);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(prepared.value);
    const pairs = [0, 1].map((a) => ({ type: "apart" as const, a, b: 1 - a, gap: 1 }));
    for (const origin of [0, 2 ** 54, 0]) {
      const place: AutoMoviePhysicsClearanceProof.Place = (_, out) =>
        out.set([origin, 0, 0, 0, 0, 0, 1, origin, 0, 0, 0, 0, 0, 1]);
      const vary: AutoMoviePhysicsClearanceProof.IAsked["vary"] = (_, __, out) => out.fill(0);
      for (const dimensions of [1, 2]) {
        const domain = Array.from({ length: dimensions }, () => ({ from: 0, to: 1 }));
        for (const slack of [tick, tick / 2, 2 * tick]) {
          const { rows, times } = check({
            pairs, place, vary, domain, resolution: new Float64Array(dimensions).fill(1),
            slack, most: 2, until: "whole",
          });
          assert.deepEqual(times, dimensions === 1 ? [0, 1] : [0.5]);
          for (const row of rows) {
            assert.equal(row.type, shift > slack ? "below" : "clear");
            assert.equal(row.least, shift ? 1 - 2 ** -53 : 1);
            if (shift <= slack) continue;
            const { worst, missed } = row.spans[0]!;
            assert.ok(worst);
            assert.equal(worst.gapUpperBound, 1);
            assert.equal(worst.gapUpperBoundExclusive, true);
            assert.equal(worst.at[0], times[0]);
            if (dimensions === 1) {
              assert.equal(missed.to!.at[0], 1);
              assert.equal(missed.to!.gapUpperBoundExclusive, true);
              assert.notEqual(missed.from!.pointA, missed.to!.pointA);
            }
          }
        }
      }
      for (const most of [1, 2]) {
        // Exactly representable padding leaves the original threshold at
        // one. An unfinished interval keeps only its admitted start pose.
        const pieces = AutoMoviePhysicsClearanceProof.proveOpeningPieces({
          ask, pairs, place, vary, domain: { from: 0, to: 1 }, resolution: 1,
          gap: 1, slacks: [2 ** -10], most: () => most,
        });
        const interrupted = most === 1 ? pieces.points ?? [] : pieces.blocked;
        if (most === 1) assert.deepEqual(pieces.blocked, []);
        assert.deepEqual(interrupted.map(({ start, end, pair, worst, gapUpperBound }) =>
          [start, end, pair, gapUpperBound, worst.gapUpperBoundExclusive]),
        shift ? [0, 1].map((pair) => [0, most - 1, pair, 1, true]) : []);
        assert.equal(pieces.undecided.length, most === 1 ? 2 : 0);
      }
    }
  }
});

test("the later deeper breach wins equal upper bounds and an exact tie retains the first pose", () => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [sphere(0, 0, 0.875), sphere(0, 0, 0.125)].map((solid) => ({
      parent: -1, line: null, solids: [solid],
    })),
  });
  assert.ok(prepared.success);
  const check = compareProofs(prepared.value);
  const tick = 2 ** -55;
  for (const [left, right] of [[0, 1], [1, 2], [2, 1], [1, 1], [0, 1]] as const) {
    const { rows, times } = check({
      pairs: [0, 1].map((a) => ({ type: "apart", a, b: 1 - a, gap: 1.5 })),
      domain: [{ from: 0, to: 1 }], resolution: Float64Array.of(0.01),
      slack: tick / 2, until: "whole", most: 2,
      place: (at, out) => out.set([
        (left + (right - left) * at[0]!) * tick, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 1,
      ]),
      vary: (_, __, out) => { out.fill(0); out[0] = Math.abs(right - left) * tick; },
    });
    assert.deepEqual(times, [0, 1]);
    for (const row of rows) {
      assert.equal(row.type, "below");
      const { worst, missed } = row.spans[0]!;
      assert.equal(missed.from!.gapUpperBound, 1);
      assert.equal(missed.to!.gapUpperBound, 1);
      assert.equal(worst!.at[0], right > left ? 1 : 0);
      assert.equal(worst!.gapUpperBoundExclusive, true);
    }
  }
});

test("fine spans share their endpoints and exhaust each breadth level in time order", () => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [0, 1].map(() => ({ parent: -1, line: null, solids: [sphere(0, 0)] })),
  });
  assert.ok(prepared.success);
  const check = compareProofs(prepared.value);
  for (const most of [8, 16]) {
    let reads = 0;
    const { rows, times } = check({
      pairs: [{ type: "measured", a: 0, b: 1, gap: 0, ballA: POINT, ballB: POINT,
        read: (places) => { ++reads; return places[1]!; } }],
      domain: [{ from: 0, to: 1 }], resolution: Float64Array.of(1),
      slack: SLACK, until: "whole", most,
      place: (at, out) => out.set([at[0]!, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]),
      vary: (from, to, out) => { out.fill(0); out[0] = to[0]! - from[0]!; },
    });
    const expected = [0, 1];
    for (let width = 2; expected.length < most; width *= 2)
      for (let i = 1; i < width && expected.length < most; i += 2)
        expected.push(i / width);
    assert.deepEqual(times, expected);
    assert.equal(reads, 2 * most); // One read per pose for each of the two proofs.
    assert.equal(rows[0]!.type, "undecided");
    assert.equal(rows[0]!.spans[0]!.from[0], 0);
    assert.equal(rows[0]!.spans.at(-1)!.to[0], 1);
  }
});

test("the box travel includes every parameter even below the largest slide's spacing", () => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [0, 1].map(() => ({ parent: -1, line: null, solids: [sphere(0, 0)] })),
  });
  assert.ok(prepared.success);
  const check = compareProofs(prepared.value);
  const tiny = 2 ** -54;
  for (const [x, y] of [[1, tiny], [tiny, 1]] as const) {
    const { rows, times } = check({
      pairs: [{ type: "measured", a: 0, b: 1, gap: 0, ballA: POINT, ballB: POINT,
        read: (places) => places[0]! }],
      domain: [{ from: 0, to: 1 }, { from: 0, to: 1 }],
      resolution: Float64Array.of(1, 1), slack: Number.EPSILON, until: "whole", most: 1,
      place: (at, out) => {
        const i = x === 1 ? 0 : 1;
        const distance = 2 * (1 - at[i]!) + tiny * (1 - 2 * at[1 - i]!);
        out.set([distance, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
      },
      vary: (from, to, out) => {
        out.fill(0);
        const dx = 2 * x * (to[0]! - from[0]!);
        const dy = 2 * y * (to[1]! - from[1]!);
        out[0] = dx && dy ? 2 + 2 * Number.EPSILON : dx + dy;
      },
    });
    assert.deepEqual(times, [0.5]);
    assert.equal(rows[0]!.type, "clear");
    // At (1, 1) the measured clearance is exactly -2^-54 metres.
    assert.ok(rows[0]!.least >= -Number.EPSILON && rows[0]!.least <= -tiny);
  }
});

test("ordered sphere proofs keep every companion and the last logical pose on edits and undo", () => {
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [sphere(0, 0), sphere(1, 0), sphere(1, 0.25)].map((solid) => ({
      parent: -1, line: null, solids: [solid],
    })),
  });
  assert.ok(prepared.success);
  const check = compareProofs(prepared.value);
  const near = { type: "apart", a: 0, b: 1, gap: 0.75 } as const;
  const graze = { type: "apart", a: 0, b: 2, gap: 0 } as const;
  const base: AutoMoviePhysicsClearanceProof.IAsked = {
    pairs: [near, graze], domain: [{ from: 0, to: 1 }], slack: 1e-18, most: 3, until: "each",
    resolution: Float64Array.of(1e-4),
    place: (at, out) => out.set([
      0, 0, 0, 0, 0, 0, 1, -(2 ** -54), 0, 0, 0, 0, 0, 1, -2 * at[0]!, 0, 0, 0, 0, 0, 1,
    ]),
    vary: (from, to, out) => {
      out.fill(0);
      out[6] = 2 * (to[0]! - from[0]!);
    },
  };
  const full = check(base);
  assert.equal(full.times.length, 3);
  // The inward shift is 2^-54 m, strictly more than the stated slack.
  assert.equal(full.rows[0]!.type, "below");
  assert.equal(full.rows[0]!.spans[0]!.worst!.gapUpperBoundExclusive, true);
  assert.equal(full.rows[1]!.type, "undecided");
  for (const change of [
    { pairs: [graze, near] }, { pairs: [near] }, { pairs: [graze] }, { slack: 0.001 },
    { domain: [{ from: 0, to: 0.5 }] }, { domain: [{ from: 0.5, to: 1 }] }, { most: 1 }, { most: 2 },
  ]) {
    const asked = { ...base, ...change };
    const edited = check(asked);
    assert.deepEqual(edited.rows.map((r) => r.pair), asked.pairs.map((_, i) => i));
    if (change.most) assert.equal(edited.times.length, change.most);
    if (change.slack) assert.equal(edited.rows[0]!.type, "clear");
    assert.deepEqual(check(base), full);
  }
});

test.each([0.1, 1])("midpoint agreement cannot certify the cubic route at vertical speed %d", (speed) => {
  const box: IAutoMovieRigSolid = {
    kind: "box", id: "obstacle", material: "stone", halfExtents: { x: 0.001, y: 0.0001, z: 1 },
    transform: { position: { x: 0.047, y: 0.025 * speed, z: 0 }, rotation },
  };
  for (const present of [true, false]) {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [present ? [sphere(0, 0, 1e-5)] : [], [box]].map((solids) => ({ parent: -1, line: null, solids })),
    });
    assert.ok(prepared.success);
    const check = compareProofs(prepared.value);
    const asked: AutoMoviePhysicsClearanceProof.IAsked = {
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 0.1 }], slack: 1e-4, most: 128, until: "first",
      resolution: Float64Array.of(1e-4),
      place: (at, out) => {
        const t = at[0]!, u = t / 0.1;
        out.set([u * (u - 0.5) * (u - 1), speed * t, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
      },
      vary: (from, to, out) => {
        out.fill(0);
        // |dx/dt| <= 5 and |dy/dt| <= 1 throughout this knot interval.
        out[0] = 6 * (to[0]! - from[0]!);
      },
    };
    const limited = check({ ...asked, most: 2 });
    const all = check(asked);
    if (!present) {
      assert.equal(all.rows[0]!.type, "untested");
      assert.equal(all.times.length, 0);
      continue;
    }
    assert.equal(limited.rows[0]!.type, "undecided");
    assert.ok(limited.rows[0]!.spans.some((s) => s.from[0]! <= 0.025 && s.to[0]! >= 0.025));
    assert.ok(all.times.includes(0.025));
    assert.equal(all.rows[0]!.type, "below");
    const hit = all.rows[0]!.spans.find((s) => s.worst)?.worst;
    assert.ok(hit && hit.distance < -1e-4);
  }
});

/** One pair whose distance is a known course, with a bound of its rate that is `loose` times too great. */
function walk(
  course: (second: number) => number,
  rate: number,
  { loose = 1, until = "each", end = 4, most = 20_000 }: {
    readonly loose?: number;
    readonly until?: AutoMoviePhysicsClearanceProof.IProps["until"];
    readonly end?: number;
    readonly most?: number;
  } = {},
) {
  const seconds: number[] = [];
  const { value } = AutoMoviePhysicsClearanceProof.prove({
    bodies: {
      links: [0, 1].map((index) => ({ parent: -1, solids: [], axis: null, id: String(index) })),
      faults: [null, null],
    } as unknown as AutoMoviePhysicsClearanceProof.IProps["bodies"],
    pairs: [{
      type: "measured", a: 0, b: 1, gap: 0, ballA: POINT, ballB: POINT,
      read: (places) => places[7]!,
    }],
    domain: [{ from: 0, to: end }],
    slack: SLACK, resolution: Float64Array.of(RESOLUTION), until, most,
    place: ([second], out) => {
      seconds.push(second!);
      out.fill(0);
      out[6] = 1;
      out[13] = 1;
      out[7] = course(second!);
    },
    vary: ([from], [to], out) => {
      out.fill(0);
      out[3] = loose * rate * (to! - from!);
    },
  });
  return { answer: value[0]!, seconds };
}

test.each([-1, 1])("deepest places of several breaches go on from the poses that are known: slope %i", (slope) => {
  // Three dips below the gap at 1.18, 2.75 and 4.32 s, each one deeper or less deep than the last.
  const course = (second: number): number =>
    0.2 + slope * 0.03 * (second - 2.75) + 0.4 * AutoMovieGeometryMath.sin(4 * second);
  const rate: number = 1.63;
  const whole = walk(course, rate, { until: "whole", end: 5 });
  const each = walk(course, rate, { until: "each", end: 5 });
  assert.equal(new Set(each.seconds).size, each.seconds.length, "a second is placed twice");
  // The walk over the whole is the same one, and what follows only adds to it.
  assert.deepEqual(each.seconds.slice(0, whole.seconds.length), whole.seconds);
  // Where each dip is deeper than the last one, the first walk already goes to the bottom of all.
  assert.equal(each.seconds.length > whole.seconds.length, slope > 0);
  assert.equal(each.answer.type, "below");
  assert.equal(each.answer.spans.length, 3);
  assert.deepEqual(
    each.answer.spans.map(({ from, to }) => [from[0], to[0]]),
    whole.answer.spans.map(({ from, to }) => [from[0], to[0]]),
  );
  for (const { from, to, least, worst } of each.answer.spans) {
    let deepest: number = Infinity;
    for (let step: number = 0; step <= 4096; ++step)
      deepest = Math.min(deepest, course(from[0]! + ((to[0]! - from[0]!) * step) / 4096));
    assert.ok(worst !== null);
    assert.equal(worst.distance, course(worst.at[0]!));
    assert.ok(worst.distance >= deepest - 1e-6 && worst.distance <= deepest + SLACK, `read ${worst.distance} of ${deepest}`);
    assert.ok(least <= deepest && least >= worst.distance - SLACK, `proven ${least} of ${deepest}`);
  }
});

test("a breach for which the poses do not last keeps what is known of it", () => {
  const course = (second: number): number =>
    0.12 + 0.03 * second + 0.4 * AutoMovieGeometryMath.sin(4 * second);
  const whole = walk(course, 1.63, { until: "whole", end: 5 });
  const some = walk(course, 1.63, { end: 5, most: whole.seconds.length + 1 });
  assert.equal(some.seconds.length, whole.seconds.length + 1);
  assert.deepEqual(some.answer.spans, whole.answer.spans);
});

test("cancels common-carrier travel for clear and initially-overlapping riding pairs while catching relative motion (#7881, #8811)", (): void => {
  const radius: number = 0.1;
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const makeSphere = (id: string) => ({
    kind: "sphere" as const,
    id,
    material: "wood",
    radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
  });
  const runCarrierCase = (
    sharedCarrier: boolean,
    localX2: (t: number) => number,
    relativeSlideBound: (from: number, to: number) => number,
  ) => {
    const prep = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [] },
        { parent: sharedCarrier ? 0 : -1, line: null, solids: [makeSphere("a")] },
        { parent: sharedCarrier ? 0 : -1, line: null, solids: [makeSphere("b")] },
      ],
    });
    assert.ok(prep.success);
    const seconds: number[] = [];
    const res = AutoMoviePhysicsClearanceProof.prove({
      bodies: prep.value,
      pairs: [{ type: "apart", a: 1, b: 2, gap: 0.05 }],
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "whole",
      most: 5_000,
      place: ([t], out) => {
        const s: number = t!;
        seconds.push(s);
        // Carrier translates 50 m along +X and rotates pi radians around +Z.
        const cx: number = 50 * s;
        const halfAngle: number = 0.5 * Math.PI * s;
        const qz: number = AutoMovieGeometryMath.sin(halfAngle);
        const qw: number = AutoMovieGeometryMath.cos(halfAngle);
        const cosA: number = AutoMovieGeometryMath.cos(Math.PI * s);
        const sinA: number = AutoMovieGeometryMath.sin(Math.PI * s);
        // Link 0: carrier
        out[0] = cx; out[1] = 0; out[2] = 0;
        out[3] = 0; out[4] = 0; out[5] = qz; out[6] = qw;
        // Link 1: fixed at local (-0.25, 0, 0) on carrier
        const x1: number = -0.25;
        out[7] = cx + cosA * x1; out[8] = sinA * x1; out[9] = 0;
        out[10] = 0; out[11] = 0; out[12] = qz; out[13] = qw;
        // Link 2: at local (localX2(s), 0, 0) on carrier
        const x2: number = localX2(s);
        out[14] = cx + cosA * x2; out[15] = sinA * x2; out[16] = 0;
        out[17] = 0; out[18] = 0; out[19] = qz; out[20] = qw;
      },
      vary: ([from], [to], out) => {
        const dt: number = to! - from!;
        out.fill(0);
        if (sharedCarrier) {
          // Carrier moves 50 m + pi rad; children have only relative motion against carrier 0.
          out[0] = 50 * dt;
          out[1] = Math.PI * dt;
          out[2] = 0;
          out[6] = relativeSlideBound(from!, to!);
        } else {
          // Without a shared carrier, both links carry the full world slide & turn.
          const worldSlide: number = (50 + Math.PI * 0.25) * dt;
          out[3] = worldSlide;
          out[4] = Math.PI * dt;
          out[6] = worldSlide + relativeSlideBound(from!, to!);
          out[7] = Math.PI * dt;
        }
      },
    });
    assert.ok(res.success);
    return { answer: res.value[0]!, poses: seconds.length };
  };

  // 1. Clear riding pair: centre distance 0.50 m -> surface distance 0.30 m > gap 0.05 m.
  // Shared carrier resolves in 2 poses (0 subdivisions); unshared control must subdivide heavily.
  const clearShared = runCarrierCase(true, () => 0.25, () => 0);
  const clearUnshared = runCarrierCase(false, () => 0.25, () => 0);
  assert.equal(clearShared.answer.type, "clear");
  assert.ok(Math.abs(clearShared.answer.least - 0.3) < 1e-9);
  assert.equal(clearShared.poses, 2);
  assert.equal(clearUnshared.answer.type, "clear");
  assert.ok(clearUnshared.poses > 20, `unshared control should subdivide (got ${clearUnshared.poses})`);

  // 2. Initial overlap with zero relative motion on moving carrier (#8811):
  // localX1 = -0.25, localX2 = -0.07 -> centre distance 0.18 m, surface distance -0.02 m.
  const overlapShared = runCarrierCase(true, () => -0.07, () => 0);
  assert.equal(overlapShared.answer.type, "below");
  assert.equal(overlapShared.poses, 2);
  assert.equal(overlapShared.answer.spans.length, 1);
  const overlapSpan = overlapShared.answer.spans[0]!;
  assert.equal(overlapSpan.from[0], 0);
  assert.equal(overlapSpan.to[0], 1);
  assert.ok(overlapSpan.missed.from !== null && overlapSpan.missed.to !== null);
  assert.ok(Math.abs(overlapSpan.missed.from.distance - -0.02) < 1e-9);
  assert.ok(Math.abs(overlapSpan.missed.to.distance - -0.02) < 1e-9);

  // 3. Negative control: relative motion on the moving carrier dips below gap at t = 0.5.
  // localX2(t) = 0.25 - 0.25 * (1 - 4*(t - 0.5)^2): at t = 0.5, x2 = 0 -> centre distance 0.25,
  // surface distance 0.05... wait: dip to -0.04 at t = 0.5 -> centre distance 0.21, surface 0.01 < gap 0.05.
  const dip = (t: number): number => 0.25 - 0.29 * (1 - 4 * (t - 0.5) * (t - 0.5));
  const dipBound = (from: number, to: number): number => 0.29 * 4 * (to - from);
  const relativeShared = runCarrierCase(true, dip, dipBound);
  assert.equal(relativeShared.answer.type, "below");
  assert.ok(relativeShared.answer.spans.length >= 1);
  const worst = relativeShared.answer.spans[0]!.worst;
  assert.ok(worst !== null);
  assert.ok(Math.abs(worst.distance - 0.01) <= SLACK + 1e-6, `worst=${worst.distance}`);
  assert.ok(Math.abs(worst.at[0]! - 0.5) <= 0.02, `worst at ${worst.at[0]}`);
});

test("defers bend allocation on zero-budget and travel-certified walking spans while catching curved hidden breaches at N and 2N", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const groundSolid = {
    kind: "terrain" as const,
    id: "floor",
    material: "stone",
    ground: {
      boundary: [
        { x: -10, z: -10 },
        { x: 10, z: -10 },
        { x: 10, z: 10 },
        { x: -10, z: 10 },
      ],
      holes: [],
      rule: { kind: "plane" as const, originHeight: 0, slopeX: 0, slopeZ: 0 },
    },
  };

  const stridePoses: number[] = [];
  const strideBends: number[] = [];
  for (const count of [8, 16]) {
    const prep = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [groundSolid as unknown as AutoMoviePhysicsClearancePreparing.ILink["solids"][number]] },
        ...Array.from({ length: count }, (_, i) => ({
          parent: -1,
          line: null,
          solids: [{
            kind: "sphere" as const,
            id: `limb${i}`,
            material: "wood",
            radius: 0.08,
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
          }],
        })),
      ],
    });
    assert.ok(prep.success);
    const pairs = Array.from({ length: count }, (_, i) => ({
      type: "apart" as const,
      a: i + 1,
      b: 0,
      gap: 0,
    }));

    // 1. Zero-budget (most = 0): zero place, vary, or bend calls; ordered undecided spans returned.
    let zeroPlace: number = 0;
    let zeroVary: number = 0;
    let zeroBend: number = 0;
    const zeroRes = AutoMoviePhysicsClearanceProof.prove({
      bodies: prep.value,
      pairs,
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "each",
      most: 0,
      place: (_at, out) => { ++zeroPlace; out.fill(0); },
      vary: (_a, _b, out) => { ++zeroVary; out.fill(0); },
      bend: (_a, _b, out) => { ++zeroBend; out.fill(0); },
    });
    assert.ok(zeroRes.success);
    assert.deepEqual([zeroPlace, zeroVary, zeroBend], [0, 0, 0]);
    assert.equal(zeroRes.value.length, count);
    assert.ok(zeroRes.value.every((ans, idx) => ans.pair === idx && ans.type === "undecided" && ans.spans.length === 1));
    const endpoints = new Set<Float64Array>();
    for (const answer of zeroRes.value) {
      const span = answer.spans[0]!;
      assert.equal(span.from[0], 0);
      assert.equal(span.to[0], 1);
      endpoints.add(span.from);
      endpoints.add(span.to);
    }
    assert.equal(endpoints.size, 2, "one domain has only two unplaced ends");

    // 2. Travel-certified walking span (links at y = 0.5..2.0 m moving 0.3 m horizontally):
    // bend is supplied but NEVER invoked, and all N pairs clear in 2 poses!
    let travelPlace: number = 0;
    let travelBend: number = 0;
    const travelRes = AutoMoviePhysicsClearanceProof.prove({
      bodies: prep.value,
      pairs,
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "each",
      most: 500,
      place: ([t], out) => {
        ++travelPlace;
        out.fill(0);
        out[6] = 1;
        for (let i: number = 0; i < count; ++i) {
          const base: number = 7 * (i + 1);
          out[base] = 0.3 * t!;
          out[base + 1] = 0.5 + 0.1 * i;
          out[base + 6] = 1;
        }
      },
      vary: ([from], [to], out) => {
        out.fill(0);
        const slide: number = 0.3 * (to! - from!);
        for (let i: number = 0; i < count; ++i) out[3 * (i + 1)] = slide;
      },
      bend: (_from, _to, out) => {
        ++travelBend;
        out.fill(0);
      },
    });
    assert.ok(travelRes.success);
    assert.equal(travelPlace, 2);
    assert.equal(travelBend, 0, "travel-certified span must not invoke bend()");
    assert.ok(travelRes.value.every((ans) => ans.type === "clear" && ans.least >= 0.25));

    // 3. Long horizontal walking stride (2.5 m > height 0.5 m): travel bound alone cannot clear,
    // so lazy bend() clears all high links in 2 poses while catching a hidden interior breach on link 1!
    let stridePlace: number = 0;
    let strideBend: number = 0;
    const strideRes = AutoMoviePhysicsClearanceProof.prove({
      bodies: prep.value,
      pairs,
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "each",
      most: 500,
      place: ([t], out) => {
        ++stridePlace;
        const s: number = t!;
        out.fill(0);
        out[6] = 1;
        for (let i: number = 0; i < count; ++i) {
          const base: number = 7 * (i + 1);
          out[base] = 2.5 * s;
          // Link 0 dips below ground at t = 0.5 (hidden interior collision: clear at t=0 and t=1!);
          // links 1..count-1 cruise straight at constant height y >= 0.6 m.
          out[base + 1] = i === 0
            ? 0.25 - 0.22 * (1 - 4 * (s - 0.5) * (s - 0.5))
            : 0.6 + 0.1 * i;
          out[base + 6] = 1;
        }
      },
      vary: ([from], [to], out) => {
        out.fill(0);
        const dt: number = to! - from!;
        for (let i: number = 0; i < count; ++i)
          out[3 * (i + 1)] = (i === 0 ? 2.5 + 0.22 * 4 : 2.5) * dt;
      },
      bend: (_from, _to, out) => {
        ++strideBend;
        out.fill(0);
        for (let i: number = 0; i < count; ++i) {
          const base: number = 4 * (i + 1);
          out[base] = i === 0 ? 2.5 + 0.88 : 2.5;
          out[base + 1] = i === 0 ? 1.76 : 0;
        }
      },
    });
    assert.ok(strideRes.success);
    assert.ok(strideBend >= 1, "unresolved straight span must invoke bend lazily");
    // Link 0 catches the exact hidden interior dip: min y = 0.03, radius = 0.08 -> min distance = -0.05 m.
    const dipAns = strideRes.value[0]!;
    assert.equal(dipAns.type, "below");
    assert.ok(dipAns.spans.length === 1 && dipAns.spans[0]!.worst !== null);
    assert.ok(Math.abs(dipAns.spans[0]!.worst.distance - -0.05) <= SLACK + 1e-6);
    assert.ok(Math.abs(dipAns.spans[0]!.worst.at[0]! - 0.5) <= 0.02);
    // All remaining count - 1 walking links clear cleanly on the first straight() check!
    for (let i: number = 1; i < count; ++i)
      assert.equal(strideRes.value[i]!.type, "clear", `link ${i} should clear`);
    stridePoses.push(stridePlace);
    strideBends.push(strideBend);
    // Negative control: without bend(), travel-only subdivision over the 2.5 m stride needs
    // strictly more poses on the same walking links.
    if (count === 8) {
      let noBendPlace: number = 0;
      const noBendRes = AutoMoviePhysicsClearanceProof.prove({
        bodies: prep.value,
        pairs,
        domain: [{ from: 0, to: 1 }],
        slack: SLACK,
        resolution: Float64Array.of(RESOLUTION),
        until: "each",
        most: 500,
        place: ([t], out) => {
          ++noBendPlace;
          const s: number = t!;
          out.fill(0);
          out[6] = 1;
          for (let i: number = 0; i < count; ++i) {
            const base: number = 7 * (i + 1);
            out[base] = 2.5 * s;
            out[base + 1] = i === 0
              ? 0.25 - 0.22 * (1 - 4 * (s - 0.5) * (s - 0.5))
              : 0.6 + 0.1 * i;
            out[base + 6] = 1;
          }
        },
        vary: ([from], [to], out) => {
          out.fill(0);
          const dt: number = to! - from!;
          for (let i: number = 0; i < count; ++i)
            out[3 * (i + 1)] = (i === 0 ? 2.5 + 0.22 * 4 : 2.5) * dt;
        },
      });
      assert.ok(noBendRes.success);
      assert.ok(
        stridePlace < noBendPlace,
        `expected lazy bend() poses (${stridePlace}) < travel-only poses (${noBendPlace})`,
      );
    }
  }
  // Pose and bend counts are O(1) invariant across N=8 and 2N=16 (all high links clear on span 0).
  assert.equal(stridePoses[0], stridePoses[1]);
  assert.equal(strideBends[0], strideBends[1]);
});

test("certifies relative clearance over common carriers with outward-rounded bounds while preserving world motion against external obstacles", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const prep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      // 0: moving carrier (world root)
      { parent: -1, line: null, solids: [] },
      // 1 & 2: two limbs carried by link 0 (common link = 0)
      {
        parent: 0,
        line: null,
        solids: [{ kind: "sphere", id: "left", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
      {
        parent: 0,
        line: null,
        solids: [{ kind: "sphere", id: "right", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
      // 3: external world obstacle (common link with 1 or 2 is -1)
      {
        parent: -1,
        line: null,
        solids: [{ kind: "sphere", id: "post", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
    ],
  });
  assert.ok(prep.success);

  // 1. Common-carrier pair (1, 2) rides 5 m along +X with zero relative motion: clears in 2 root poses
  //    (zero halvings) while world obstacle pair (1, 3) crosses the post at t = 0.5 and catches the breach!
  let placeCalls: number = 0;
  const both = AutoMoviePhysicsClearanceProof.prove({
    bodies: prep.value,
    pairs: [
      { type: "apart", a: 1, b: 2, gap: 0.05 },
      { type: "apart", a: 1, b: 3, gap: 0.05 },
    ],
    domain: [{ from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(RESOLUTION),
    until: "each",
    most: 400,
    place: ([t], out) => {
      ++placeCalls;
      const x: number = 5 * t!;
      out.set([
        x, 0, 0, 0, 0, 0, 1,
        x, 0, 0, 0, 0, 0, 1,
        x, 0.35, 0, 0, 0, 0, 1,
        2.5, 0, 0, 0, 0, 0, 1,
      ]);
    },
    vary: ([a], [b], out) => {
      out.fill(0);
      out[0] = 5 * (b! - a!); // carrier world translation only; links 1 & 2 have 0 relative slide/turn
    },
  });
  assert.ok(both.success);
  assert.equal(both.value[0]!.type, "clear");
  assert.ok(Math.abs(both.value[0]!.least - 0.15) < 1e-12);
  assert.equal(both.value[1]!.type, "below");
  assert.ok(both.value[1]!.spans.length === 1 && both.value[1]!.spans[0]!.worst !== null);
  assert.ok(Math.abs(both.value[1]!.spans[0]!.worst.at[0]! - 0.5) <= 0.01);

  // Relative pair alone needs only the 2 endpoint poses (zero subdivision despite 5 m world travel).
  let relativeOnlyCalls: number = 0;
  const relOnly = AutoMoviePhysicsClearanceProof.prove({
    bodies: prep.value,
    pairs: [{ type: "apart", a: 1, b: 2, gap: 0.05 }],
    domain: [{ from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(RESOLUTION),
    until: "each",
    most: 400,
    place: ([t], out) => {
      ++relativeOnlyCalls;
      const x: number = 5 * t!;
      out.set([
        x, 0, 0, 0, 0, 0, 1,
        x, 0, 0, 0, 0, 0, 1,
        x, 0.35, 0, 0, 0, 0, 1,
        2.5, 0, 0, 0, 0, 0, 1,
      ]);
    },
    vary: ([a], [b], out) => {
      out.fill(0);
      out[0] = 5 * (b! - a!);
    },
  });
  assert.ok(relOnly.success && relOnly.value[0]!.type === "clear");
  assert.equal(relativeOnlyCalls, 2);
  assert.ok(placeCalls > relativeOnlyCalls);

  // 2. Outward-rounded directed controls (measured endpoints, independent links, 2-pose budget).
  const eps: number = Number.EPSILON;
  const ball0 = { centre: { x: 0, y: 0, z: 0 }, radius: 0 };
  const measuredProof = (
    gap: number,
    distance: number,
    slack: number,
    slideA: number,
    slideB: number,
  ) =>
    AutoMoviePhysicsClearanceProof.prove({
      bodies: prep.value,
      pairs: [
        {
          type: "measured",
          a: 0,
          b: 3,
          gap,
          ballA: ball0,
          ballB: ball0,
          read: () => distance,
        },
      ],
      domain: [{ from: 0, to: 1 }],
      slack,
      resolution: Float64Array.of(0.25),
      until: "each",
      most: 2,
      place: (_at, out) => {
        out.set([
          0, 0, 0, 0, 0, 0, 1,
          0, 0, 0, 0, 0, 0, 1,
          0, 1.2, 0, 0, 0, 0, 1,
          5, 0, 0, 0, 0, 0, 1,
        ]);
      },
      vary: (_a, _b, out) => {
        out.fill(0);
        out[0] = slideA;
        out[9] = slideB;
      },
    });

  // 2a. Gap 0, distance 1, slides 2 and 2^-53, slack 2^-52 -> clear with finite least <= -2^-54
  //     (exact low = -2^-54; nearest-only gives 0; previous test also allowed -Infinity).
  const tight = measuredProof(0, 1, eps, 2, eps / 2);
  assert.ok(tight.success);
  assert.equal(tight.value[0]!.type, "clear");
  assert.ok(Number.isFinite(tight.value[0]!.least), `expected finite least, got ${tight.value[0]!.least}`);
  assert.ok(tight.value[0]!.least <= -eps / 4, `expected outward-rounded least <= ${-eps / 4}, got ${tight.value[0]!.least}`);

  // 2b. Gap 1, slack 1/2, zero travel: distance 1/2 - 2^-54 breaches strictly while 1/2 clears (tie preserved).
  const halfMinus = measuredProof(1, 0.5 - eps / 4, 0.5, 0, 0);
  assert.ok(halfMinus.success);
  assert.equal(halfMinus.value[0]!.type, "below");
  assert.ok(halfMinus.value[0]!.spans.length === 1 && halfMinus.value[0]!.spans[0]!.worst !== null);
  const halfTie = measuredProof(1, 0.5, 0.5, 0, 0);
  assert.ok(halfTie.success);
  assert.equal(halfTie.value[0]!.type, "clear");

  // 2c. Gap 1, ends d = 2, travel 2^-53: downward low = 1 - 2^-53 plus gap rounds back up to 2 naively;
  //     directed lowerSum(low, gap) keeps published least strictly below 2.
  const gapCarry = measuredProof(1, 2, 0.001, eps / 2, 0);
  assert.ok(gapCarry.success);
  assert.equal(gapCarry.value[0]!.type, "clear");
  assert.ok(Number.isFinite(gapCarry.value[0]!.least) && gapCarry.value[0]!.least < 2, `expected least < 2, got ${gapCarry.value[0]!.least}`);
});

test("rejects infinite bend rates across rate jumps, keeps world-fixed terrain out of common motion, and preserves 2^54 relative levers and exact turnsInItself", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };

  // 1. Finding 1: V-shaped rate jump crossing ground with bend emitting Infinity must refine and catch breach,
  //    never collapsing Infinity * 0 -> NaN -> sag = 0.
  const jumpPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      {
        parent: -1,
        line: null,
        solids: [
          {
            kind: "terrain",
            id: "floor",
            material: "wood",
            ground: {
              boundary: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }],
              holes: [],
              rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
            },
          } as unknown as IAutoMovieRigSolid,
        ],
      },
      {
        parent: -1,
        line: null,
        solids: [{ kind: "sphere", id: "jumper", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
    ],
  });
  assert.ok(jumpPrep.success);
  for (const allInfinite of [false, true]) {
    const res = AutoMoviePhysicsClearanceProof.prove({
      bodies: jumpPrep.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0.01 }],
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "each",
      most: 400,
      place: ([t], out) => {
        const y: number = 0.05 + 0.5 * Math.abs(t! - 0.5); // 0.30 at ends, 0.05 at t=0.5 -> penetration -0.05 m
        out.set([0, 0, 0, 0, 0, 0, 1, 0, y, 0, 0, 0, 0, 1]);
      },
      vary: ([a], [b], out) => {
        out.fill(0);
        out[3] = 0.5 * (b! - a!);
      },
      bend: (a, b, out) => {
        if (allInfinite) {
          out.fill(Infinity);
          return;
        }
        out.fill(0);
        out[4] = 0.5;
        // Straddling the kink at t = 0.5 has infinite acceleration (matches Kinematics placeUnits).
        out[5] = a < 0.5 && b > 0.5 ? Infinity : 0;
      },
    });
    assert.ok(res.success);
    assert.equal(res.value[0]!.type, "below", `allInfinite=${allInfinite} must catch V-kink breach`);
    assert.ok(res.value[0]!.spans[0]?.worst !== null);
    assert.ok(Math.abs(res.value[0]!.spans[0]!.worst!.at[0]! - 0.5) <= 0.01);
  }

  // 2. Finding 2: World-fixed terrain sharing a descending parent link must NOT cancel world motion.
  const terrainParentPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: null, solids: [] },
      {
        parent: 0,
        line: null,
        solids: [
          {
            kind: "terrain",
            id: "world-ground",
            material: "wood",
            ground: {
              boundary: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }],
              holes: [],
              rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
            },
          } as unknown as IAutoMovieRigSolid,
        ],
      },
      {
        parent: 0,
        line: null,
        solids: [{ kind: "sphere", id: "rider", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
    ],
  });
  assert.ok(terrainParentPrep.success);
  const terrainRes = AutoMoviePhysicsClearanceProof.prove({
    bodies: terrainParentPrep.value,
    pairs: [{ type: "apart", a: 1, b: 2, gap: 0.01 }],
    domain: [{ from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(RESOLUTION),
    until: "each",
    most: 400,
    place: ([t], out) => {
      const y: number = 0.25 - 0.5 * t!; // starts clear (+0.15 m), ends penetrating (-0.35 m)
      out.set([0, y, 0, 0, 0, 0, 1, 0, y, 0, 0, 0, 0, 1, 0, y, 0, 0, 0, 0, 1]);
    },
    vary: ([a], [b], out) => {
      out.fill(0);
      out[0] = 0.5 * (b! - a!); // motion on shared parent link 0 only
    },
  });
  assert.ok(terrainRes.success);
  assert.equal(terrainRes.value[0]!.type, "below");
  assert.ok(terrainRes.value[0]!.spans[0]?.worst !== null);

  // 3. Finding 3: 2^54 world translation cannot erase a 1 m local lever on a rotating sphere
  //    (tested at X = 0 and X = 2^54, with and without bend bounds).
  const leverPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      {
        parent: -1,
        line: { x: 0, y: 0, z: 1 },
        solids: [{ kind: "sphere", id: "arm", material: "wood", radius: 1 / 16, transform: { position: { x: 1, y: 0, z: 0 }, rotation: still } }],
      },
      {
        parent: -1,
        line: null,
        solids: [{ kind: "sphere", id: "target", material: "wood", radius: 1 / 16, transform: { position: { x: 0, y: 1, z: 0 }, rotation: still } }],
      },
    ],
  });
  assert.ok(leverPrep.success);
  for (const worldX of [0, 2 ** 54]) {
    for (const withBend of [false, true]) {
      const res = AutoMoviePhysicsClearanceProof.prove({
        bodies: leverPrep.value,
        pairs: [{ type: "apart", a: 0, b: 1, gap: 0.01 }],
        domain: [{ from: 0, to: 1 }],
        slack: SLACK,
        resolution: Float64Array.of(RESOLUTION),
        until: "each",
        most: 400,
        place: ([t], out) => {
          const halfAngle: number = 0.5 * Math.PI * t!; // full angle = pi * t (centres coincide at t = 0.5)
          out.set([
            worldX, 0, 0, 0, 0, Math.sin(halfAngle), Math.cos(halfAngle),
            worldX, 0, 0, 0, 0, 0, 1,
          ]);
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          out[1] = Math.PI * (b! - a!);
        },
        ...(withBend
          ? {
              bend: (_a: number, _b: number, out: Float64Array) => {
                out.fill(0);
                out[2] = Math.PI;
              },
            }
          : {}),
      });
      assert.ok(res.success);
      assert.equal(res.value[0]!.type, "below", `worldX=${worldX} withBend=${withBend} must catch midpoint collision`);
      assert.ok(res.value[0]!.spans[0]?.worst !== null);
      assert.ok(Math.abs(res.value[0]!.spans[0]!.worst!.at[0]! - 0.5) <= 0.01);
    }
  }

  // 4. Finding 3: turnsInItself omits spin only for certified axial symmetry, never a slightly tilted long capsule.
  const tiltAngle: number = 1e-10;
  const capsulePrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: { x: 0, y: 1, z: 0 }, solids: [] },
      {
        parent: 0,
        line: null,
        solids: [{ kind: "capsule", id: "axial", material: "wood", radius: 0.1, halfLength: 50, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
      {
        parent: 0,
        line: null,
        solids: [
          {
            kind: "capsule",
            id: "tilted",
            material: "wood",
            radius: 0.1,
            halfLength: 50,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: Math.sin(tiltAngle / 2), w: Math.cos(tiltAngle / 2) },
            },
          },
        ],
      },
      {
        parent: -1,
        line: null,
        solids: [{ kind: "sphere", id: "probe", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
    ],
  });
  assert.ok(capsulePrep.success);
  // Probe stands 0.25 m from Y axis (distance 0.05 m from capsule surface, gap 0.02 m -> excess +0.03 m).
  // Spinning 1 rad about Y gives 0 travel for the exact axial capsule (2 poses), while the 1e-10 rad tilted
  // capsule MUST NOT omit spin (travel = 50.1 * 1 > 0.03 -> subdivides beyond 2 poses).
  let axialPoses: number = 0;
  const axialRes = AutoMoviePhysicsClearanceProof.prove({
    bodies: capsulePrep.value,
    pairs: [{ type: "apart", a: 1, b: 3, gap: 0.02 }],
    domain: [{ from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(RESOLUTION),
    until: "each",
    most: 100,
    place: ([t], out) => {
      ++axialPoses;
      const sy: number = Math.sin(0.5 * t!);
      const cy: number = Math.cos(0.5 * t!);
      out.set([
        0, 0, 0, 0, sy, 0, cy,
        0, 0, 0, 0, sy, 0, cy,
        0, 0, 0, 0, sy, 0, cy,
        0.25, 0, 0, 0, 0, 0, 1,
      ]);
    },
    vary: ([a], [b], out) => {
      out.fill(0);
      out[1] = b! - a!;
    },
  });
  assert.ok(axialRes.success && axialRes.value[0]!.type === "clear");
  assert.equal(axialPoses, 2);

  let tiltedPoses: number = 0;
  const tiltedRes = AutoMoviePhysicsClearanceProof.prove({
    bodies: capsulePrep.value,
    pairs: [{ type: "apart", a: 2, b: 3, gap: 0.02 }],
    domain: [{ from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(RESOLUTION),
    until: "each",
    most: 100,
    place: ([t], out) => {
      ++tiltedPoses;
      const sy: number = Math.sin(0.5 * t!);
      const cy: number = Math.cos(0.5 * t!);
      out.set([
        0, 0, 0, 0, sy, 0, cy,
        0, 0, 0, 0, sy, 0, cy,
        0, 0, 0, 0, sy, 0, cy,
        0.25, 0, 0, 0, 0, 0, 1,
      ]);
    },
    vary: ([a], [b], out) => {
      out.fill(0);
      out[1] = b! - a!;
    },
  });
  assert.ok(tiltedRes.success);
  assert.ok(tiltedPoses > 2, `slightly tilted long capsule must not omit spin (poses=${tiltedPoses})`);

  // 5. Finding 2: Dynamic terrain override via shapes.solids with change=0 and shared descending parent
  //    must NOT cancel common motion (slot keys fixed before resolution).
  const dynTerrainSolid: IAutoMovieRigSolid = {
    kind: "terrain",
    id: "dyn-ground",
    material: "wood",
    ground: {
      boundary: [{ x: -5, z: -5 }, { x: 5, z: -5 }, { x: 5, z: 5 }, { x: -5, z: 5 }],
      holes: [],
      rule: { kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 },
    },
  } as unknown as IAutoMovieRigSolid;
  const dynSolids: readonly IAutoMovieRigSolid[] = [dynTerrainSolid];
  const dynPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: null, solids: [] },
      { parent: 0, line: null, solids: [] },
      {
        parent: 0,
        line: null,
        solids: [{ kind: "sphere", id: "dyn-rider", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
    ],
  });
  assert.ok(dynPrep.success);
  const dynRes = AutoMoviePhysicsClearanceProof.prove({
    bodies: dynPrep.value,
    pairs: [{ type: "apart", a: 1, b: 2, gap: 0.01 }],
    domain: [{ from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(RESOLUTION),
    until: "each",
    most: 400,
    shapes: {
      solids: (link) => (link === 1 ? dynSolids : null),
      change: () => 0,
    },
    place: ([t], out) => {
      // Descends from y = 0.25 at ends to y = 0.05 at t = 0.5 (penetration -0.05 m) and returns.
      const y: number = 0.05 + 0.4 * Math.abs(t! - 0.5);
      out.set([0, y, 0, 0, 0, 0, 1, 0, y, 0, 0, 0, 0, 1, 0, y, 0, 0, 0, 0, 1]);
    },
    vary: ([a], [b], out) => {
      out.fill(0);
      out[0] = 0.4 * (b! - a!);
    },
  });
  assert.ok(dynRes.success);
  assert.equal(dynRes.value[0]!.type, "below");
  assert.ok(dynRes.value[0]!.spans[0]?.worst !== null);

  // 6. Finding 2: Unmarked measured pair reading world-Y separation of two points rotating half a turn
  //    about Z must catch interior breach at gap 0.5, while `relative: true` Euclidean distance clears in 2 poses.
  const rotMeasuredPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: { x: 0, y: 0, z: 1 }, solids: [] },
      { parent: 0, line: null, solids: [] },
      { parent: 0, line: null, solids: [] },
    ],
  });
  assert.ok(rotMeasuredPrep.success);
  const ballUnit0 = { centre: { x: 0, y: 0, z: 0 }, radius: 0 };
  const ballUnit1 = { centre: { x: 0, y: 1, z: 0 }, radius: 0 };
  const runMeasuredTurn = (relative: boolean) => {
    let poses: number = 0;
    const res = AutoMoviePhysicsClearanceProof.prove({
      bodies: rotMeasuredPrep.value,
      pairs: [
        {
          type: "measured",
          a: 1,
          b: 2,
          gap: 0.5,
          ballA: ballUnit0,
          ballB: ballUnit1,
          ...(relative ? { relative: true as const } : {}),
          read: (places) => {
            // Link 1 origin is (0,0,0), link 2 local (0,1,0) rotated by q_z(pi*t) has world (-sin(pi*t), cos(pi*t), 0).
            const qz: number = places[7 * 2 + 5]!;
            const qw: number = places[7 * 2 + 6]!;
            const wy: number = 1 - 2 * qz * qz;
            const wx: number = -2 * qw * qz;
            return relative ? Math.hypot(wx, wy) : Math.abs(wy);
          },
        },
      ],
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "each",
      most: 400,
      place: ([t], out) => {
        ++poses;
        const ha: number = 0.5 * Math.PI * t!;
        const s: number = Math.sin(ha);
        const c: number = Math.cos(ha);
        out.set([
          0, 0, 0, 0, 0, s, c,
          0, 0, 0, 0, 0, s, c,
          0, 0, 0, 0, 0, s, c,
        ]);
      },
      vary: ([a], [b], out) => {
        out.fill(0);
        out[1] = Math.PI * (b! - a!);
      },
    });
    return { res, poses };
  };
  const worldYMeasured = runMeasuredTurn(false);
  assert.ok(worldYMeasured.res.success);
  assert.equal(worldYMeasured.res.value[0]!.type, "below");
  assert.ok(worldYMeasured.res.value[0]!.spans[0]?.worst !== null);
  const relEuclidMeasured = runMeasuredTurn(true);
  assert.ok(relEuclidMeasured.res.success);
  assert.equal(relEuclidMeasured.res.value[0]!.type, "clear");
  assert.equal(relEuclidMeasured.poses, 2);

  // 7. Finding 2: 2D box proof with mixed-corner shape deformation max(0, x-0.5)*max(0, 0.5-y) on [0,1]^2
  //    must query whole-box change(link, from, to) and catch the breach at (x=1, y=0).
  const boxDeformPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: null, solids: [{ kind: "sphere", id: "fixed", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }] },
      { parent: -1, line: null, solids: [{ kind: "sphere", id: "grow", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }] },
    ],
  });
  assert.ok(boxDeformPrep.success);
  const deformOf = (x: number, y: number): number => Math.max(0, x - 0.5) * Math.max(0, 0.5 - y);
  const boxDeformRes = AutoMoviePhysicsClearanceProof.prove({
    bodies: boxDeformPrep.value,
    pairs: [{ type: "apart", a: 0, b: 1, gap: 0.01 }],
    domain: [{ from: 0, to: 1 }, { from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(0.05, 0.05),
    until: "whole",
    most: 500,
    shapes: {
      solids: (link, at) => {
        if (link !== 1) return null;
        const r: number = 0.1 + deformOf(at[0]!, at[1]!);
        return [{ kind: "sphere", id: "grow", material: "wood", radius: r, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }];
      },
      change: (link, from, to) =>
        link !== 1
          ? 0
          : Math.max(0, to[0]! - 0.5) * Math.max(0, 0.5 - from[1]!) -
            Math.max(0, from[0]! - 0.5) * Math.max(0, 0.5 - to[1]!),
    },
    place: (_at, out) => {
      out.set([0, 0, 0, 0, 0, 0, 1, 0.35, 0, 0, 0, 0, 0, 1]);
    },
    vary: (_from, _to, out) => {
      out.fill(0);
    },
  });
  assert.ok(boxDeformRes.success);
  assert.equal(boxDeformRes.value[0]!.type, "below");

  // 8. Finding 3: Exact dyadic turnsInItself controls (rounded cross-product tie & 2^54 capsule endpoint rounding).
  const diag = { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 };
  const exactSpinPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      {
        parent: -1,
        line: diag,
        solids: [{ kind: "sphere", id: "tie", material: "wood", radius: 0.1, transform: { position: { x: 1.5, y: 1.5 + Number.EPSILON, z: 0 }, rotation: still } }],
      },
      {
        parent: -1,
        line: diag,
        solids: [{ kind: "capsule", id: "far-cap", material: "wood", radius: 0.1, halfLength: 1, transform: { position: { x: 2 ** 54, y: 2 ** 54, z: 0 }, rotation: still } }],
      },
      {
        parent: -1,
        line: null,
        solids: [{ kind: "sphere", id: "obs", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
      },
    ],
  });
  assert.ok(exactSpinPrep.success);
  // Capsule at (2^54, 2^54, 0) with halfLength 1, radius 0.1 must preserve its full reach >= 1.1.
  assert.ok(exactSpinPrep.value.balls[4 * 1 + 3]! >= 1.1);
  // Both link 0 (rounded cross tie) and link 1 (vertical capsule at 2^54 on diagonal) must retain spin
  // under genuine rotation about diag with representable geometry, clearing cleanly with finite least > gap
  // and poses > 2 (proving turnsInItself did not falsely omit spin and far capsule kept its half-length).
  for (const [linkIdx, obsPos, gap] of [
    [0, [1.5 + 0.25, 1.5, 0], 0.02] as const,
    [1, [2 ** 54 + 4, 2 ** 54, 0], 3.5] as const,
  ]) {
    let spinPoses: number = 0;
    const spinRes = AutoMoviePhysicsClearanceProof.prove({
      bodies: exactSpinPrep.value,
      pairs: [{ type: "apart", a: linkIdx, b: 2, gap }],
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "each",
      most: 64,
      place: ([t], out) => {
        ++spinPoses;
        const half: number = 0.5 * t!; // theta(t) = 1 * t about diag so half(travel) > excess on [0, 1]
        const s: number = Math.sin(half);
        const c: number = Math.cos(half);
        const qx: number = diag.x * s;
        const qy: number = diag.y * s;
        out.set([
          0, 0, 0, linkIdx === 0 ? qx : 0, linkIdx === 0 ? qy : 0, 0, linkIdx === 0 ? c : 1,
          0, 0, 0, linkIdx === 1 ? qx : 0, linkIdx === 1 ? qy : 0, 0, linkIdx === 1 ? c : 1,
          obsPos[0], obsPos[1], obsPos[2], 0, 0, 0, 1,
        ]);
      },
      vary: ([a], [b], out) => {
        out.fill(0);
        out[3 * linkIdx + 1] = b! - a!;
      },
    });
    assert.ok(spinRes.success);
    assert.equal(spinRes.value[0]!.type, "clear", `exact dyadic spin link=${linkIdx} must certify clear`);
    assert.ok(Number.isFinite(spinRes.value[0]!.least) && spinRes.value[0]!.least > gap);
    assert.ok(spinPoses > 2, `exact dyadic spin control link=${linkIdx} must retain spin (poses=${spinPoses})`);
  }

  // 8b. Upright capsule centred locally at Y = 2^54 (halfLength 1, radius 1/8) over level ground
  //     at Y = 2^54 - 2: preserves local extent through preparation, pruning, and proof (0.875 m).
  const highCapPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      {
        parent: -1,
        line: null,
        solids: [
          {
            kind: "terrain",
            id: "high-cap-plane",
            material: "wood",
            ground: {
              kind: "ground",
              spaceId: "high-cap-space",
              surfaceId: "high-cap-surface",
              key: "high-cap-key",
              boundary: [{ x: -4, z: -4 }, { x: 4, z: -4 }, { x: 4, z: 4 }, { x: -4, z: 4 }],
              holes: [],
              rule: { kind: "plane", originHeight: 2 ** 54 - 2, slopeX: 0, slopeZ: 0 },
            },
          },
        ],
      },
      {
        parent: -1,
        line: null,
        solids: [
          {
            kind: "capsule",
            id: "high-cap-rod",
            material: "wood",
            radius: 0.125,
            halfLength: 1,
            transform: { position: { x: 0, y: 2 ** 54, z: 0 }, rotation: still },
          },
        ],
      },
    ],
  });
  assert.ok(highCapPrep.success);
  assert.ok(highCapPrep.value.balls[4 * 1 + 3]! >= 1.125);
  const highCapBreach = AutoMoviePhysicsClearanceProof.prove({
    bodies: highCapPrep.value,
    pairs: [{ type: "apart", a: 1, b: 0, gap: 1.0 }],
    domain: [{ from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(RESOLUTION),
    until: "each",
    most: 64,
    place: (_at, out) => {
      out.set([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
    },
    vary: (_a, _b, out) => {
      out.fill(0);
    },
  });
  assert.ok(highCapBreach.success);
  assert.equal(highCapBreach.value[0]!.type, "below");
  assert.ok(Math.abs(highCapBreach.value[0]!.least - 0.875) < 1e-11);
  assert.ok(highCapBreach.value[0]!.spans.length > 0);
  const highCapWorst = highCapBreach.value[0]!.spans[0]!.worst;
  assert.ok(highCapWorst !== null && Math.abs(highCapWorst.distance - 0.875) < 1e-11);
  const highCapClear = AutoMoviePhysicsClearanceProof.prove({
    bodies: highCapPrep.value,
    pairs: [{ type: "apart", a: 1, b: 0, gap: 0.5 }],
    domain: [{ from: 0, to: 1 }],
    slack: SLACK,
    resolution: Float64Array.of(RESOLUTION),
    until: "each",
    most: 64,
    place: (_at, out) => {
      out.set([0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1]);
    },
    vary: (_a, _b, out) => {
      out.fill(0);
    },
  });
  assert.ok(highCapClear.success);
  assert.equal(highCapClear.value[0]!.type, "clear");
  assert.ok(highCapClear.value[0]!.least > 0.5 && highCapClear.value[0]!.least <= 0.875 + 1e-11);

  // 9. Finding 3: Relative plane offset AND finite rim at Y = 2^54 (local Y = -1, ground h = Y - 2,
  //    radius = 1/8 -> interior gap 0.875 m, rim at x = 0 from origin x = 1 -> sqrt(2) - 1/8 ≈ 1.2892 m).
  for (const baseY of [0, 2 ** 54]) {
    const planeHeight: number = baseY - 2;
    const farGroundPrep = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        {
          parent: -1,
          line: null,
          solids: [
            {
              kind: "terrain",
              id: "high-plane",
              material: "wood",
              ground: {
                boundary: [{ x: -10, z: -10 }, { x: 0, z: -10 }, { x: 0, z: 10 }, { x: -10, z: 10 }],
                holes: [],
                rule: { kind: "plane", originHeight: planeHeight, slopeX: 0, slopeZ: 0 },
              },
            } as unknown as IAutoMovieRigSolid,
          ],
        },
        {
          parent: -1,
          line: null,
          solids: [{ kind: "sphere", id: "low-ball", material: "wood", radius: 0.125, transform: { position: { x: 0, y: -1, z: 0 }, rotation: still } }],
        },
      ],
    });
    assert.ok(farGroundPrep.success);
    const runFarGround = (gap: number, originX: number, slide: number) =>
      AutoMoviePhysicsClearanceProof.prove({
        bodies: farGroundPrep.value,
        pairs: [{ type: "apart", a: 0, b: 1, gap }],
        domain: [{ from: 0, to: 1 }],
        slack: SLACK,
        resolution: Float64Array.of(RESOLUTION),
        until: "each",
        most: 100,
        place: ([t], out) => {
          out.set([0, 0, 0, 0, 0, 0, 1, originX + slide * t!, baseY, 0, 0, 0, 0, 1]);
        },
        vary: ([a], [b], out) => {
          out.fill(0);
          out[3] = Math.abs(slide) * (b! - a!);
        },
        bend: (_a, _b, out) => {
          out.fill(0);
          out[4] = Math.abs(slide);
        },
      });
    // Interior over patch [-10, 0]: true clearance 0.875 m breaches at 1.5 and clears at 0.5.
    const farBreach = runFarGround(1.5, -5, 2);
    assert.ok(farBreach.success);
    assert.equal(farBreach.value[0]!.type, "below", `baseY=${baseY} interior must catch 0.875 m < 1.5 m`);
    const farClear = runFarGround(0.5, -5, 2);
    assert.ok(farClear.success);
    assert.equal(farClear.value[0]!.type, "clear", `baseY=${baseY} interior must clear 0.875 m > 0.5 m`);
    // Beyond rim at x = 1: true rim clearance sqrt(2) - 0.125 ≈ 1.2892 m breaches at 1.5 and clears at 1.0.
    const rimBreach = runFarGround(1.5, 1, 0);
    assert.ok(rimBreach.success);
    assert.equal(rimBreach.value[0]!.type, "below", `baseY=${baseY} rim must catch 1.2892 m < 1.5 m`);
    assert.ok(Math.abs(rimBreach.value[0]!.spans[0]!.worst!.distance - (Math.SQRT2 - 0.125)) < 1e-9);
    const rimClear = runFarGround(1.0, 1, 0);
    assert.ok(rimClear.success);
    assert.equal(rimClear.value[0]!.type, "clear", `baseY=${baseY} rim must clear 1.2892 m > 1.0 m`);
  }
});

test("enforces outward sphere boundary rounding and low-work most=1, box most=0, and invariantClear controls at N=8 and 2N=16", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const makeSphere = (id: string, radius: number = 0.1): IAutoMovieRigSolid => ({
    kind: "sphere",
    id,
    material: "wood",
    radius,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: still },
  });

  // 1. Outward sphere separation boundary control: at y = 0.712, r = 0.1, exact separation is
  //    0.51199999999999995515 < 0.512 (round-to-nearest ballSeparation rounds up +0.5 ULP to 0.512).
  //    Gap 0.512 must never certify clear; prev(0.512) clears; next(0.512) breaches strictly.
  const pairPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: null, solids: [makeSphere("a")] },
      { parent: -1, line: null, solids: [makeSphere("b")] },
    ],
  });
  assert.ok(pairPrep.success);
  const proveAt712 = (gap: number) =>
    AutoMoviePhysicsClearanceProof.prove({
      bodies: pairPrep.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap }],
      domain: [{ from: 0, to: 0 }],
      slack: 1e-18,
      resolution: Float64Array.of(1e-4),
      until: "whole",
      most: 8,
      place: (_at, out) => {
        out.set([0, 0, 0, 0, 0, 0, 1, 0, 0.712, 0, 0, 0, 0, 1]);
      },
      vary: (_a, _b, out) => {
        out.fill(0);
      },
    });
  const atTie = proveAt712(0.512);
  assert.ok(atTie.success);
  assert.equal(atTie.value[0]!.type, "below");
  assert.equal(atTie.value[0]!.spans[0]!.worst!.gapUpperBoundExclusive, true);
  assert.equal(atTie.value[0]!.least, AutoMovieGeometryMath.adjacentFloat64(0.512, false));
  const belowTie = proveAt712(AutoMovieGeometryMath.adjacentFloat64(0.512, false));
  assert.ok(belowTie.success && belowTie.value[0]!.type === "clear");
  assert.equal(belowTie.value[0]!.least, AutoMovieGeometryMath.adjacentFloat64(0.512, false));
  const aboveTie = proveAt712(AutoMovieGeometryMath.adjacentFloat64(0.512, true));
  assert.ok(aboveTie.success && aboveTie.value[0]!.type === "below");

  // 1b. End-to-end center-difference + norm + radius enclosure controls (translated, diagonal,
  //     and exact Pythagorean ties): decide before rounding the projected gap.
  const makeEighthSphere = (id: string) => ({
    kind: "sphere" as const,
    id,
    material: "steel",
    radius: 0.125,
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const eighthPrep = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      { parent: -1, line: null, solids: [makeEighthSphere("a")] },
      { parent: -1, line: null, solids: [makeEighthSphere("b")] },
    ],
  });
  assert.ok(eighthPrep.success);
  const proveStatic = (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    gap: number,
  ) =>
    AutoMoviePhysicsClearanceProof.prove({
      bodies: eighthPrep.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap }],
      domain: [{ from: 0, to: 0 }],
      slack: 1e-18,
      resolution: Float64Array.of(1e-4),
      until: "whole",
      most: 8,
      place: (_at, out) => {
        out.set([ax, ay, 0, 0, 0, 0, 1, bx, by, 0, 0, 0, 0, 1]);
      },
      vary: (_a, _b, out) => {
        out.fill(0);
      },
    });

  // Translated sub-ULP inward shift: xA = 2^-54, xB = 1 -> fl(1 - 2^-54) = 1, exact clearance
  // is 0.75 - 2^-54 < 0.75; gap = 0.75 must never return clear.
  const shiftIn = proveStatic(Number.EPSILON / 4, 0, 1, 0, 0.75);
  assert.ok(shiftIn.success);
  assert.equal(shiftIn.value[0]!.type, "below");
  assert.equal(shiftIn.value[0]!.spans[0]!.worst!.gapUpperBound, 0.75);
  assert.equal(shiftIn.value[0]!.least, AutoMovieGeometryMath.adjacentFloat64(0.75, false));
  const shiftInSafe = proveStatic(Number.EPSILON / 4, 0, 1, 0, AutoMovieGeometryMath.adjacentFloat64(0.75, false));
  assert.ok(shiftInSafe.success && shiftInSafe.value[0]!.type === "clear");

  // Translated sub-ULP outward shift: xA = -2^-53, xB = 1 -> fl(1 + 2^-53) = 1, exact clearance
  // is 0.75 + 2^-53 === nextUp(0.75); gap = nextUp(0.75) must never report below.
  const nextThreeQuarters: number = AutoMovieGeometryMath.adjacentFloat64(0.75, true);
  const shiftOut = proveStatic(-(Number.EPSILON / 2), 0, 1, 0, nextThreeQuarters);
  assert.ok(shiftOut.success);
  assert.equal(shiftOut.value[0]!.type, "clear");
  assert.equal(shiftOut.value[0]!.least, nextThreeQuarters);
  const shiftOutClear = proveStatic(-(Number.EPSILON / 2), 0, 1, 0, 0.75);
  assert.ok(shiftOutClear.success && shiftOutClear.value[0]!.type === "clear");

  // Diagonal (1, 1, 0): hypot(1, 1, 0) rounds UP above sqrt(2). Gap = fl(sqrt(2)) - 0.25 must
  // never return clear; prev(fl(sqrt(2))) - 0.25 clears; nextUp(fl(sqrt(2)) - 0.25) breaches.
  const sqrt2Hi: number = AutoMovieGeometryMath.hypot(1, 1, 0);
  const sqrt2Lo: number = AutoMovieGeometryMath.adjacentFloat64(sqrt2Hi, false);
  const diagTie = proveStatic(0, 0, 1, 1, sqrt2Hi - 0.25);
  assert.ok(diagTie.success);
  assert.equal(diagTie.value[0]!.type, "below");
  assert.equal(diagTie.value[0]!.spans[0]!.worst!.gapUpperBoundExclusive, true);
  assert.equal(diagTie.value[0]!.least, sqrt2Lo - 0.25);
  const diagClear = proveStatic(0, 0, 1, 1, sqrt2Lo - 0.25);
  assert.ok(diagClear.success && diagClear.value[0]!.type === "clear");
  const diagBelow = proveStatic(0, 0, 1, 1, AutoMovieGeometryMath.adjacentFloat64(sqrt2Hi - 0.25, true));
  assert.ok(diagBelow.success && diagBelow.value[0]!.type === "below");

  // Diagonal (2, 3, 0): hypot(2, 3, 0) rounds DOWN below sqrt(13). Gap = nextUp(fl(sqrt(13)) - 0.25)
  // exceeds the exact gap by more than the slack, as the squared comparison above shows.
  const sqrt13Lo: number = AutoMovieGeometryMath.hypot(2, 3, 0);
  const diagDown = proveStatic(0, 0, 2, 3, AutoMovieGeometryMath.adjacentFloat64(sqrt13Lo - 0.25, true));
  assert.ok(diagDown.success);
  assert.equal(diagDown.value[0]!.type, "below");
  assert.equal(diagDown.value[0]!.spans[0]!.worst!.gapUpperBoundExclusive, true);

  // Exact ties preserved: axis-aligned (1, 0, 0) -> 0.75 and Pythagorean (3, 4, 0) -> 4.75.
  const exactAxis = proveStatic(0, 0, 1, 0, 0.75);
  assert.ok(exactAxis.success && exactAxis.value[0]!.type === "clear");
  assert.equal(exactAxis.value[0]!.least, 0.75);
  const exactPythag = proveStatic(0, 0, 3, 4, 4.75);
  assert.ok(exactPythag.success && exactPythag.value[0]!.type === "clear");
  assert.equal(exactPythag.value[0]!.least, 4.75);
  const exactPythagBelow = proveStatic(0, 0, 3, 4, AutoMovieGeometryMath.adjacentFloat64(4.75, true));
  assert.ok(exactPythagBelow.success && exactPythagBelow.value[0]!.type === "below");

  // A half-turn around X preserves an offset on X. The exact centre
  // separation is one even though a generic rotation envelope straddles it.
  const offset = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      {
        parent: -1, line: null,
        solids: [{
          ...makeEighthSphere("a"),
          transform: { position: { x: 1, y: 0, z: 0 }, rotation: still },
        }],
      },
      { parent: -1, line: null, solids: [makeEighthSphere("b")] },
    ],
  });
  assert.ok(offset.success);
  for (const gap of [0.75, nextThreeQuarters]) {
    const rotated = AutoMoviePhysicsClearanceProof.prove({
      bodies: offset.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap }],
      domain: [{ from: 0, to: 0 }],
      slack: 1e-18,
      resolution: Float64Array.of(1e-4),
      until: "whole",
      most: 1,
      place: (_, out) => out.set([0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 0, 0, 1]),
      vary: (_, __, out) => { out.fill(0); },
    });
    assert.ok(rotated.success);
    assert.equal(rotated.value[0]!.type, gap === 0.75 ? "clear" : "below");
    assert.equal(rotated.value[0]!.least, 0.75);
  }

  // 2. Low-work controls at N=8 and 2N=16:
  //    (a) proveOverTime most=1 shares 2 endpoint arrays across all N pairs with 1 place, 0 vary/bend;
  //    (b) proveOverBox most=0 defers multi-axis allocations (O(1) Float64Arrays, 2 shared endpoints, 0 place/vary);
  //    (c) proveOverTime invariantClear skips the end narrowphase read on zero-travel clear static apart pairs.
  const boxF64Counts: number[] = [];
  const OrigFloat64 = globalThis.Float64Array;
  for (const count of [8, 16]) {
    const prep = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [makeSphere("base")] },
        ...Array.from({ length: count }, (_, i) => ({
          parent: -1,
          line: null,
          solids: [makeSphere(`p${i}`)],
        })),
      ],
    });
    assert.ok(prep.success);
    const ask = AutoMoviePhysicsClearanceProof.prepare()(prep.value);
    const pairs: readonly AutoMoviePhysicsClearanceProof.IPair[] = Array.from({ length: count }, (_, i) => ({
      type: "apart",
      a: 0,
      b: i + 1,
      gap: 0.05,
    }));

    // (a) proveOverTime most=1: pair 0 breaches at t=0, remaining pairs are clear at t=0.
    let onePlace: number = 0;
    let oneVary: number = 0;
    let oneBend: number = 0;
    const oneRes = ask({
      pairs,
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "each",
      most: 1,
      place: (_at, out) => {
        ++onePlace;
        out.fill(0);
        out[6] = 1;
        for (let i: number = 0; i < count; ++i) {
          out[7 * (i + 1) + 1] = i === 0 ? 0.1 : 0.6 + 0.1 * i;
          out[7 * (i + 1) + 6] = 1;
        }
      },
      vary: (_a, _b, out) => { ++oneVary; out.fill(0); },
      bend: (_a, _b, out) => { ++oneBend; out.fill(0); },
    });
    assert.ok(oneRes.success);
    assert.deepEqual([onePlace, oneVary, oneBend], [1, 0, 0]);
    assert.equal(oneRes.value[0]!.type, "below");
    assert.ok(oneRes.value[0]!.spans[0]!.worst !== null && oneRes.value[0]!.spans[0]!.worst.at[0] === 0);
    const oneEnds = new Set<Float64Array>();
    for (let i: number = 0; i < count; ++i) {
      const span: AutoMoviePhysicsClearanceProof.ISpan = oneRes.value[i]!.spans[0]!;
      assert.equal(span.from[0], 0);
      assert.equal(span.to[0], 1);
      oneEnds.add(span.from);
      oneEnds.add(span.to);
      if (i > 0) {
        assert.equal(oneRes.value[i]!.type, "undecided");
        assert.equal(span.worst, null);
      }
    }
    assert.equal(oneEnds.size, 2, `N=${count}: most=1 must share 2 endpoint arrays`);

    // (b) proveOverBox most=0: 0 place/vary calls, 2 shared endpoints, O(1) Float64Array allocations,
    //     and empty() pruning preserved.
    let boxPlace: number = 0;
    let boxVary: number = 0;
    let f64Allocs: number = 0;
    const resolution2D = Float64Array.of(0.1, 0.1);
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
      construct(target, argArray, newTarget) {
        ++f64Allocs;
        return Reflect.construct(target, argArray, newTarget);
      },
    });
    let boxZero: ReturnType<AutoMoviePhysicsClearanceProof.Prove>;
    try {
      boxZero = ask({
        pairs,
        domain: [{ from: 0, to: 1 }, { from: 0, to: 2 }],
        slack: SLACK,
        resolution: resolution2D,
        until: "whole",
        most: 0,
        place: (_at, out) => { ++boxPlace; out.fill(0); },
        vary: (_a, _b, out) => { ++boxVary; out.fill(0); },
      });
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
    }
    assert.ok(boxZero.success);
    assert.deepEqual([boxPlace, boxVary], [0, 0]);
    const boxEnds = new Set<Float64Array>();
    for (const ans of boxZero.value) {
      assert.equal(ans.type, "undecided");
      assert.equal(ans.spans.length, 1);
      boxEnds.add(ans.spans[0]!.from);
      boxEnds.add(ans.spans[0]!.to);
    }
    assert.equal(boxEnds.size, 2, `N=${count}: proveOverBox most=0 must share 2 endpoint arrays`);
    boxF64Counts.push(f64Allocs);
    assert.ok(f64Allocs <= 6, `N=${count}: proveOverBox most=0 allocated ${f64Allocs} Float64Arrays`);

    const boxEmpty = ask({
      pairs,
      domain: [{ from: 0, to: 1 }, { from: 0, to: 2 }],
      slack: SLACK,
      resolution: resolution2D,
      until: "whole",
      most: 0,
      empty: () => true,
      place: () => { throw new Error("empty box must not place"); },
      vary: () => { throw new Error("empty box must not vary"); },
    });
    assert.ok(boxEmpty.success);
    assert.ok(boxEmpty.value.every((ans) => ans.type === "undecided" && ans.spans.length === 0));

    // (c) proveOverTime invariantClear: zero-travel clear static apart pairs skip reading the end pose
    //     while a measured pair with zero travel still reads both endpoints.
    let measuredReads: number = 0;
    const invRes = ask({
      pairs: [
        ...pairs,
        {
          type: "measured",
          a: 0,
          b: 1,
          gap: 0.05,
          ballA: POINT,
          ballB: POINT,
          read: () => {
            ++measuredReads;
            return 0.5;
          },
        },
      ],
      domain: [{ from: 0, to: 1 }],
      slack: SLACK,
      resolution: Float64Array.of(RESOLUTION),
      until: "each",
      most: 10,
      place: (_at, out) => {
        out.fill(0);
        out[6] = 1;
        for (let i: number = 0; i < count; ++i) {
          out[7 * (i + 1) + 1] = 0.35 + 0.05 * i;
          out[7 * (i + 1) + 6] = 1;
        }
      },
      vary: (_a, _b, out) => {
        out.fill(0);
      },
    });
    assert.ok(invRes.success);
    assert.ok(invRes.value.every((ans) => ans.type === "clear"));
    assert.equal(measuredReads, 2, "measured pair must still read both endpoints even at zero travel");
  }
  assert.equal(boxF64Counts[0], boxF64Counts[1], "proveOverBox most=0 Float64Array count must be O(1) in N");
});

test("curved clearance agrees with an independent circular arc at two scales and both gap sides", () => {
  const sphereSolid = (y: number, radius: number): IAutoMovieRigSolid => ({
    kind: "sphere", id: "ball", material: "stone", radius,
    transform: { position: { x: 0, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  const rotatingPair = (props: {
    readonly scale: number;
    readonly radius: number;
    readonly distance: number;
    readonly ballRadius: number;
    readonly fromAngle: number;
    readonly sweep: number;
    readonly until?: "whole" | "first";
    readonly domain?: readonly { readonly from: number; readonly to: number }[];
    readonly gap?: number;
    readonly withBend?: boolean;
  }) => {
    const { scale, radius, distance, ballRadius, fromAngle, sweep } = props;
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [] },
        { parent: -1, line: null, solids: [sphereSolid(distance * scale, ballRadius * scale)] },
        { parent: 0, line: null, solids: [sphereSolid(radius * scale, ballRadius * scale)] },
      ],
    });
    assert.ok(prepared.success);
    let poses = 0;
    const result = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 1, b: 2, gap: props.gap ?? 0 }],
      domain: props.domain ?? [{ from: 0, to: 1 }],
      slack: 0.001 * scale,
      resolution: Float64Array.from({ length: props.domain?.length ?? 1 }, () => 0.001),
      until: props.until ?? "whole",
      most: 400,
      place: (time, out) => {
        ++poses;
        const angle = fromAngle + sweep * time[0]!;
        out.fill(0);
        out[5] = AutoMovieGeometryMath.sin(angle / 2);
        out[6] = AutoMovieGeometryMath.cos(angle / 2);
        out[13] = 1;
        out.copyWithin(14, 0, 7);
      },
      vary: (from, to, out) => {
        out.fill(0);
        out[1] = Math.abs(sweep) * (to[0]! - from[0]!);
      },
      ...(props.withBend === false ? {} : {
        bend: (_from: number, _to: number, out: Float64Array) => {
          out.fill(0);
          out[2] = Math.abs(sweep);
        },
      }),
    });
    assert.ok(result.success);
    return { answer: result.value[0]!, poses };
  };
  // #9230 chord control: arc radius 65 mm, sweep 80°, radii sum 53 mm.
  const radius = 0.065, ball = 0.0265, sweep = (80 * Math.PI) / 180;
  const chordGap = radius * AutoMovieGeometryMath.cos(sweep / 2) - 2 * ball;
  const arcGap = radius - 2 * ball;
  assert.ok(arcGap > 0 && chordGap < 0, `arc=${arcGap}, chord=${chordGap}`);
  const chord = rotatingPair({
    scale: 1, radius, distance: 0, ballRadius: ball,
    fromAngle: -sweep / 2, sweep,
  });
  assert.equal(chord.answer.type, "clear");
  assert.ok(Number.isFinite(chord.answer.least) && chord.answer.least >= 0 && chord.answer.least <= arcGap);
  assert.deepEqual(chord.answer.spans, []);
  assert.ok(chord.poses <= 8, `poses=${chord.poses}`);
  // Fixed geometry through equality and both sides of the gap.
  const belowGap = rotatingPair({
    scale: 1, radius, distance: 0, ballRadius: ball, fromAngle: -sweep / 2, sweep, gap: arcGap - 0.002,
  });
  assert.equal(belowGap.answer.type, "clear");
  const atGap = rotatingPair({
    scale: 1, radius, distance: 0, ballRadius: ball, fromAngle: -sweep / 2, sweep, gap: arcGap,
  });
  assert.equal(atGap.answer.type, "clear");
  const overGap = rotatingPair({
    scale: 1, radius, distance: 0, ballRadius: ball, fromAngle: -sweep / 2, sweep, gap: arcGap + 0.002,
  });
  assert.equal(overGap.answer.type, "below");

  for (const scale of [1, 1e-3]) {
    // R = 1, D = 2, radii sum 1.02: the aligned minimum at angle 0 is a breach of 0.02,
    // while the endpoints (-0.8, 0.4) and midpoint (-0.2) are clear.
    const R = 1, D = 2, r = 0.51;
    const nearest = Math.abs(D - R) - 2 * r;
    const slack = 0.001 * scale;
    const breachThreshold = 2 * r - 0.001;
    const breachAngle = AutoMovieGeometryMath.acos((R * R + D * D - breachThreshold * breachThreshold) / (2 * R * D));
    const firstSecond = (0.8 - breachAngle) / 1.2;
    const breach = rotatingPair({
      scale, radius: R, distance: D, ballRadius: r, fromAngle: -0.8, sweep: 1.2,
    });
    assert.equal(breach.answer.type, "below");
    const worst = breach.answer.spans.flatMap(({ worst }) => worst === null ? [] : [worst]);
    assert.ok(worst.length > 0);
    assert.ok(worst.some(({ distance }) => Math.abs(distance - nearest * scale) <= slack), JSON.stringify(worst.map(({ distance }) => distance)));
    assert.ok(worst.some(({ at }) => Math.abs(at[0]! - 2 / 3) <= 0.01), JSON.stringify(worst.map(({ at }) => at[0])));
    const first = rotatingPair({
      scale, radius: R, distance: D, ballRadius: r, fromAngle: -0.8, sweep: 1.2, until: "first",
    });
    assert.equal(first.answer.type, "below");
    const firstSpan = first.answer.spans[0]!;
    assert.ok(firstSpan.worst !== null, "first ordered span must carry the witness");
    assert.ok(firstSpan.from[0]! <= firstSpan.worst.at[0]! && firstSpan.worst.at[0]! <= firstSpan.to[0]!);
    const slope = (R * D * AutoMovieGeometryMath.sin(breachAngle)) / breachThreshold * 1.2;
    const timeError = 0.001 + (0.001 * scale) / (slope * scale);
    assert.ok(Math.abs(firstSpan.worst.at[0]! - firstSecond) <= timeError,
      `witness ${firstSpan.worst.at[0]} vs ${firstSecond}, error ${timeError}`);
    // Only the first parameter moves the sphere in this two-axis box.
    const cut = rotatingPair({
      scale, radius: R, distance: D, ballRadius: r, fromAngle: -0.8, sweep: 1.2,
      domain: [{ from: 0, to: 2 / 3 }, { from: 2 / 3, to: 1 }], withBend: false,
    });
    assert.equal(cut.answer.type, "below");
    assert.ok(cut.answer.spans.some(({ to, from }) => from[0]! <= 2 / 3 && to[0]! >= 2 / 3));
    // Separate one-dimensional proofs on both sides of the aligned instant.
    const left = rotatingPair({
      scale, radius: R, distance: D, ballRadius: r, fromAngle: -0.8, sweep: 1.2,
      domain: [{ from: 0, to: 2 / 3 }],
    });
    const right = rotatingPair({
      scale, radius: R, distance: D, ballRadius: r, fromAngle: -0.8, sweep: 1.2,
      domain: [{ from: 2 / 3, to: 1 }],
    });
    assert.equal(left.answer.type, "below");
    assert.equal(right.answer.type, "below");
    const leftWorst = left.answer.spans.flatMap(({ worst }) => worst === null ? [] : [worst]);
    const rightWorst = right.answer.spans.flatMap(({ worst }) => worst === null ? [] : [worst]);
    assert.ok(leftWorst.some(({ at }) => Math.abs(at[0]! - 2 / 3) <= 0.01), JSON.stringify(leftWorst.map(({ at }) => at[0])));
    assert.ok(rightWorst.some(({ at }) => Math.abs(at[0]! - 2 / 3) <= 0.01), JSON.stringify(rightWorst.map(({ at }) => at[0])));
    // The clear side of the same geometry stays clear.
    const clear = rotatingPair({
      scale, radius: R, distance: D, ballRadius: r, fromAngle: 0.5, sweep: 0.5,
    });
    assert.equal(clear.answer.type, "clear");
  }
});
