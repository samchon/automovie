import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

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
