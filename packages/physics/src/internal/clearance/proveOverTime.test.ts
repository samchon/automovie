import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsClearancePreparing as Preparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceProof as Proof } from "../../services/AutoMoviePhysicsClearanceProof";

const POINT: Proof.IBall = { centre: { x: 0, y: 0, z: 0 }, radius: 0 };
const [SLACK, RESOLUTION] = [0.001, 0.001] as const;

/** One pair whose distance is a known course, with a bound of its rate that is `loose` times too great. */
function walk(
  course: (second: number) => number,
  rate: number,
  { loose = 1, until = "each", end = 4, most = 20_000 }: {
    readonly loose?: number;
    readonly until?: Proof.IProps["until"];
    readonly end?: number;
    readonly most?: number;
  } = {},
) {
  const seconds: number[] = [];
  const { value } = Proof.prove({
    bodies: {
      links: [0, 1].map((index) => ({ parent: -1, solids: [], axis: null, id: String(index) })),
      faults: [null, null],
    } as unknown as Proof.IProps["bodies"],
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
    const prep = Preparing.prepare({
      links: [
        { parent: -1, line: null, solids: [] },
        { parent: sharedCarrier ? 0 : -1, line: null, solids: [makeSphere("a")] },
        { parent: sharedCarrier ? 0 : -1, line: null, solids: [makeSphere("b")] },
      ],
    });
    assert.ok(prep.success);
    const seconds: number[] = [];
    const res = Proof.prove({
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
