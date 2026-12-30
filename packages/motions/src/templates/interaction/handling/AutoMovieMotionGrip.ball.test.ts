import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCoordinateReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { checkGripGap } from "../../../internal/test/staging/checkGripGap";
import { gripBall as ball } from "../../../internal/test/staging/gripBall";
import { RADII, RANGE_END, TOUCHES, gripHand as hand, thumbGeometry } from "../../../internal/test/staging/gripHand";
import { playActs } from "../../../internal/test/staging/playActs";
import { readClosingGap } from "../../../internal/test/staging/readClosingGap";
import { AutoMovieMotionClosing } from "../../../primitives/closing/AutoMovieMotionClosing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionGrip } from "./AutoMovieMotionGrip";

describe("A hand that closes on a ball in its palm", (): void => {
  test.each(([0.9, 1.1] as const).flatMap((scale) => RADII.map((radius) => [scale, radius] as const)))("every digit of a hand at scale %s touches a ball of %d m or is bent as far as it goes, and none enters it", (scale, radius): void => {
    // A pose is solved in a record or, with a bound of its own, as a service.
    const counts = { executed: 0, reused: 0, active: 0, peak: 0 };
    const compiler = new AutoMovieCompiler({
      observe(event, done) {
        if (event.name !== "stagingCompilation.pose") return;
        if (event.type === "reuse") ++counts.reused;
        if (event.type !== "execute" && event.type !== "service") return;
        ++counts.executed;
        counts.peak = Math.max(counts.peak, ++counts.active);
        done?.(() => { --counts.active; });
      },
    });
    try {
      const person = hand(scale);
      assert.ok(person.rig.type === "rig");
      const grasp = AutoMovieMotionGrip.closes({ ...AutoMovieMotionGrip.CUPPED, body: person.id, side: "right", on: "ball", opposes: true, depth: 0, spread: TOUCHES, parts: null });
      const [first, ...others] = grasp.members;
      const bodies = [person, ball(radius)];
      const statements = [
        AutoMovieMotionContact.hold({ id: "lies", from: STAGE_START, a: onPart("ball", "middle"), b: shifted(onPart("a", "rightPalm"), { y: radius }), lead: 0, lasts: null, stance: UNSTATED }),
        AutoMovieMotionClosing.close({ ...grasp, id: "grips", from: STAGE_START, members: [first!, ...others], arrives: 0.4, closes: 0.6, lasts: null }),
      ];
      const played = playActs({ seconds: 1.5, gravity: 0, compiler, bodies, statements });
      const prepared = { ...counts };
      assert.ok(prepared.executed > 0, JSON.stringify(prepared));
      assert.equal(prepared.active, 0);
      assert.equal(prepared.peak, 1, "a finger pose must not recursively execute another pose");
      const [pair, ...more] = played.report.pairs.filter(({ meeting }) => meeting?.path.join("/") === "grips/way/solid");
      assert.ok(pair !== undefined && more.length === 0, "the digits and the ball were not tested");
      assert.ok(pair.least !== null && pair.least.value >= 0, `a digit entered the ball: ${JSON.stringify(pair)}`);
      let reads = 0;
      const observed: Required<IPlayedActs> = { ...played, reader: {
        read: (request) => {
          ++reads;
          return played.reader.read(request);
        },
        batch: (requests) => {
          reads += requests.length;
          return played.reader.batch(requests);
        },
      } };
      const gap = readClosingGap(observed, "a", grasp.members.map(({ solid }) => solid.part), "ball");
      const open = played.second("grips/open");
      const close = played.second("grips/closed");
      const spans = [gap(0, open, 24), gap(open, close, 36), gap(close, 1.5, 36)];
      assert.equal(reads, 25 + 37 + 37);
      for (const span of spans) {
        if (span.shown.shown.least >= 0) continue;
        assert.fail(JSON.stringify({ prepared, span }));
      }
      const instants = [0, 0.1, 0.4, 0.6, 0.8, 1, 1.25, 1.5];
      const firstRead = played.reader.read({ second: 1.3, side: "right" });
      const requests = Array.from({ length: 64 }, (_, i) => ({
        second: instants[i % instants.length]!, side: i % 16 < 8 ? "right" as const : "left" as const,
      }));
      const samples = played.reader.batch(requests);
      assert.equal(samples.length, requests.length);
      for (const i of requests.keys()) {
        const at = requests.length - 1 - i;
        assert.deepEqual(samples[at], played.reader.read(requests[at]!));
      }
      assert.deepEqual(played.reader.read({ second: 1.3, side: "right" }), firstRead);
      const gaps = checkGripGap(played, "a", grasp.members.map(({ solid }) => solid.part), "ball");
      const { squared, q } = thumbGeometry(scale, radius);
      const joint = (name: string, axis = "flexion") => played.value("a", "rightThumb" + name, 1.5, axis, "left");
      const m = joint("Metacarpal");
      const a = joint("Metacarpal", "abduction");
      const p = joint("Proximal");
      for (const part of ["Proximal", "Distal"]) {
        const centre = squared(m, a, p, part === "Distal" ? joint("Distal") : undefined);
        const expected = (Math.sqrt(centre) - q) * scale / 1000;
        const actual = gaps.get("rightThumb" + part)!;
        assert.ok(Math.abs(expected - actual) <= 64 * Number.EPSILON, JSON.stringify({ part, expected, actual }));
      }
      const fingers = grasp.members.map(({ solid, by }, index) => {
        const { answers } = said(played, `grips/way/closes${index}`);
        const gap = gaps.get(solid.part);
        const joints = by.map((joint) => ({
          name: joint.of, limit: mostOf(played, joint),
          closed: played.value("a", joint.of, 1.5, joint.axis),
          before: played.value("a", joint.of, 1.5, joint.axis, "left"),
        }));
        const met = answers.length > 0 && answers.every(({ outcome }) => outcome.type === "met");
        /** The joint that has range left because its end would push the next pad into the ball. */
        let stopped: string | null = null;
        if (solid.part === "rightThumbProximal" && scale === 1.1) {
          // A reported obstruction must agree with the played sphere gap.
          // At the requested range end it is the next pad that enters the ball.
          for (const { outcome } of answers) {
            if (outcome.type !== "nearest") continue;
            assert.equal(outcome.remains.unit, "m");
            assert.ok(gap !== undefined && Math.abs(outcome.remains.value - gap) <= 64 * Number.EPSILON);
            assert.ok(outcome.against.some((one) => one.type === "statement" &&
              one.statement.path.join("/") === "grips/way/solid"), JSON.stringify(outcome));
            const limit = joints.find(({ name }) => name === solid.part)!.limit;
            const distal = joint("Distal");
            assert.ok(squared(m, a, limit, distal) < q * q,
              JSON.stringify({ scale, radius, m, a, p, limit, distal }));
            const next = gaps.get("rightThumbDistal");
            // Bent any further, it would push the next pad into the ball however that pad's own
            // joint stands. The distance is a sinusoid of that angle, without a peak between two degrees
            // that both lie inside.
            const farthest = Math.max(...Array.from({ length: 81 }, (_, angle) => squared(m, a, p + RANGE_END, angle)));
            if (next !== undefined && next >= 0 && next <= TOUCHES && farthest < q * q) stopped = solid.part;
          }
        }
        return { part: solid.part, gap, met, stopped, answers: answers.length, joints, outcomes: answers.map(({ outcome }) => outcome) };
      });
      // A digit touches, or each joint that brings it is at its end. One joint alone may stay before
      // its end: the one between a pad and the next one, where that next pad already lies on the ball.
      const misses = fingers.filter(({ gap, met, stopped, answers, joints }) => {
        const reaches = gap !== undefined && (!met || gap <= TOUCHES);
        const within = joints.every(({ name, closed, before, limit }) =>
          closed === before && closed <= limit && (met || name === stopped || closed >= limit - RANGE_END));
        return !(reaches && answers > 0 && within);
      });
      // Check the cost of reading each hand even when geometry blocks a digit.
      assert.deepEqual(counts, prepared, "reading the played hand asks for no further pose");
      assert.deepEqual(misses, [], JSON.stringify({ scale, radius, misses, prepared, fingers }));
      // A longer hold of the same closing takes the answers it has, so that it solves nothing.
      const extended = playActs({ seconds: 1.6, gravity: 0, compiler, bodies, statements });
      assert.ok(counts.reused > prepared.reused, "the compiler reuses recorded pose requests on a second compile " + JSON.stringify({ scale, radius, prepared, counts }));
      assert.equal(counts.executed, prepared.executed, "extending the horizon executes no extra pose " + JSON.stringify({ scale, radius, prepared, counts }));
      assert.deepEqual(extended.reader.read({ second: 1.5, side: "left" }), played.reader.read({ second: 1.5, side: "left" }));
    } finally {
      compiler.close();
    }
  });
});

function said({ report }: IPlayedActs, name: string): IPlayedActs["report"]["statements"][number] {
  return report.statements.find(({ statement }) => statement.path.join("/") === name) ?? assert.fail(`${name} is not in the report`);
}

/** The end of the range of an axis whose range is fixed. */
function mostOf({ motion }: IPlayedActs, { body, of, axis }: IAutoMovieCoordinateReference): number {
  const joint = motion.bodies.find(({ id }) => id === body)?.rig.rig.joints?.find(({ id }) => id === of);
  assert.ok(joint?.motion.type === "axes", `${of} has no axes`);
  const range = joint.motion.axes.find(({ id }) => id === axis)?.range;
  assert.ok(range !== undefined && range !== null,`${of} has no range`);
  return range.most;
}
