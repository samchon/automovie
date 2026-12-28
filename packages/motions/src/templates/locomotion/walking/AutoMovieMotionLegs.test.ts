import type { IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { numberOf } from "../../../internal/test/staging/numberOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { playActs } from "../../../internal/test/staging/playActs";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionLegs } from "./AutoMovieMotionLegs";

useStageCompiler();

const ground = placeBox({ id: "ground", half: { x: 4, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });

/** Rear left, front left, rear right and front right, one by one. The two front feet beside each other would leave nothing ahead of the trunk. */
const CRAWLS = { foot2: 0, foot0: 0.25, foot3: 0.5, foot1: 0.75 } as const;

/** Two groups of three, each with the first and the last foot of one side and the middle one of the other. */
const TRIPODS = { foot0: 0, foot1: 0.5, foot2: 0.5, foot3: 0, foot4: 0, foot5: 0.5 } as const;

/** The site of a frame that faces it. */
const siteOf = (frame: IAutoMovieFrameReference): string | undefined =>
  frame.type === "offset" ? siteOf(frame.from) : frame.type === "body" ? frame.frame : assert.fail(frame.type);

/** Metres ahead by which a stand has gone from where the foot stood. */
const wayOf = (frame: IAutoMovieFrameReference): number => {
  assert.ok(frame.type === "carried" && frame.to.type === "aligned" && frame.to.place.type === "held" && frame.to.place.frame.type === "offset");
  return numberOf(frame.to.place.frame.shift?.z);
};

describe("Legged gaits through the SDK", (): void => {
  test.each([false, true])("successive plants advance in the starting trunk frame (turned %s)", (turned): void => {
    const walker = placeWalker({ id: "carrier", legs: 6, height: 0.52, speed: 0.08 });
    const start = walker.start!;
    const { played, errors } = drawActs({
      bodies: [ground, turned ? {
        ...walker,
        start: {
          ...start,
          place: { ...start.place, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
          velocity: { linear: { x: 0.08, y: 0, z: 0 } },
        },
      } : walker],
      statements: [AutoMovieMotionLegs.go({
        id: "crossing", from: STAGE_START, body: "carrier", trunk: onPart("carrier"),
        feet: TRIPODS, passes: 2, stride: { z: 0.16 }, period: 2, duty: 0.75, lift: 0.02, sinks: 0.03, near: 0.015,
      })],
    });
    // Foot zero bears from 0.5 to 2 s, then from 2.5 to 4 s.
    const first = played.frame("carrier", "foot0", 1.25).position;
    const next = played.frame("carrier", "foot0", 3.25).position;
    assertNear(next.x - first.x, turned ? 0.16 : 0, "stride along world X");
    assertNear(next.z - first.z, turned ? 0 : 0.16, "stride along world Z");
    for (const [at, planted] of [[0.5, first], [2.5, next]] as const)
      assertNear(distanceOf(played.frame("carrier", "foot0", at).position, planted), 0, "no slide after landing");
    assert.deepEqual(errors, []);
  });

  /** The declaration of a crawl of two passes. */
  const crawl = (more: Partial<AutoMovieMotionLegs.IGo> = {}) => AutoMovieMotionLegs.go({
    id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
    feet: CRAWLS, passes: 2, stride: { z: 0.16 }, period: 2, duty: 0.8, lift: 0.02, sinks: 0.03, near: 0.015, ...more,
  });

  test("equal phases share their last stand without rereading the feet for each leg", (): void => {
    for (const count of [2, 32, 64, 128]) {
      for (const staggered of [false, true]) {
        let reads = 0;
        const feet: Record<string, number> = {};
        for (let i = 0; i < count; ++i)
          Object.defineProperty(feet, `foot${i}`, {
            enumerable: true,
            get() {
              ++reads;
              return staggered && i % 2 === 0 ? 0.5 : 0;
            },
          });
        const act = crawl({ feet });
        // One traversal to bring the names into scope, one to declare the feet.
        assert.ok(reads >= count && reads <= 2 * count, `${reads} reads for ${count} feet`);
        const second = secondsOf(act, "way/steps/way");
        const end = secondsOf(act)("end");
        assert.equal(end, staggered ? 5 : 4);
        const rests = findStatement(act, "way/steps/way", "group").statements.flatMap((one) =>
          one.type === "relation" && one.during.to !== null && second(one.during.to) === end ? [siteOf(one.b)] : []);
        assert.deepEqual(rests, staggered ? Array.from({ length: count / 2 }, (_, i) => `foot${2 * i + 1}`) : []);
      }
    }
  });

  test("every foot stands on its last place until the last one has done its pass", (): void => {
    const act = crawl();
    const second = secondsOf(act, "way/steps/way");
    const end: number = secondsOf(act)("end");
    assertNear(end, 5.5, "two passes and the phase of the last foot");
    const { members } = findStatement(act, "way/steps/way/pass", "cycle");
    // The last pass of a member ends by its phase later than the second pass.
    const passing = members.flatMap(({ phase, statements }) => statements.flatMap((one) =>
      one.type === "relation" ? [{ foot: siteOf(one.b), until: 4 + 2 * phase, place: 0.16 * (1 + phase + 0.6) }] : []));
    const after = findStatement(act, "way/steps/way", "group").statements.flatMap((one) =>
      one.type === "relation" && one.during.to !== null && second(one.during.to) === end
        ? [{ foot: siteOf(one.b), from: second(one.during.from), place: wayOf(one.a) }] : []);
    assert.deepEqual(after.map(({ foot }) => foot).sort(), ["foot0", "foot2", "foot3"]);
    for (const { foot, from, place } of after) {
      const passed = passing.find((one) => one.foot === foot) ?? assert.fail(foot);
      // It is where the trunk was over it half way through its last stand, which has 0.8 of a pass.
      assertNear(from, passed.until, `${foot} stays from its last pass on`, 1e-9);
      assertNear(place, passed.place, `${foot} stays on its last place`, 1e-9);
    }
    assert.deepEqual(passing.filter(({ until }) => until === end).map(({ foot }) => foot), ["foot1"]);
  });

  test("the trunk goes evenly as low as it is stated to, and a slower pass brings every moment later", (): void => {
    const points = (more?: Partial<AutoMovieMotionLegs.IGo>) => {
      const act = crawl(more);
      const { course } = findStatement(act, "way/goes", "path");
      assert.ok(course.type === "points");
      return course.points.map(({ at, shift }) => [secondsOf(act, "way")(at ?? assert.fail("no moment")), numberOf(shift?.z), numberOf(shift?.y)] as const);
    };
    const [even, slow] = [points(), points({ period: 3 })];
    assert.equal(even[0]?.[2], 0);
    for (const [index, [second, way, height]] of even.entries()) {
      assertNear(way, 0.08 * second, `way at ${second}`, 1e-9);
      if (index > 0) assertNear(height, -0.03, `height at ${second}`, 1e-9);
      assertNear(slow[index]![0], 1.5 * second, `moment ${index}`, 1e-9);
      assertNear(slow[index]![1], way, `way ${index}`, 1e-9);
    }
    assertNear(even.at(-1)![0], 5.5, "the end", 1e-9);
    // Feet that all begin with the pass end with the last whole one, whose border is the end.
    const together = points({ feet: { foot0: 0, foot1: 0, foot2: 0, foot3: 0 } }).map(([second]) => second);
    assert.deepEqual([new Set(together).size, together.at(-1)], [together.length, 4]);
    // Longer walks keep O(1) waypoints instead of emitting collinear points per pass.
    const many = points({ passes: 10 });
    assert.equal(many.length, 4);
    assertNear(many.at(-1)![0], 21.5, "10 passes end", 1e-9);
  });

  test("a foot stays on its first place until it swings, or as long as it is told to", (): void => {
    const first = (more?: Partial<AutoMovieMotionLegs.IGo>) => {
      const act = crawl(more);
      const second = secondsOf(act, "way/steps/way");
      return Object.fromEntries(findStatement(act, "way/steps/way", "group").statements.flatMap((one) =>
        one.type === "relation" && one.during.to !== null && second(one.during.from) === 0 ? [[siteOf(one.b)!, second(one.during.to)]] : []));
    };
    // Passes of 2 s. The foot that goes first swings at once.
    for (const [declared, expected] of [[first(), { foot0: 0.5, foot3: 1, foot1: 1.5 }], [first({ leaves: 0.4 }), { foot0: 0.5, foot3: 0.8, foot1: 0.8 }]] as const) {
      assert.deepEqual(Object.keys(declared).sort(), Object.keys(expected).sort());
      for (const [foot, until] of Object.entries(expected)) assertNear(declared[foot]!, until, foot, 1e-9);
    }
  });

  // Three feet of six stand around the trunk from the first step on. A crawl on four that begins square has the trunk ahead of them in its second step.
  test.each([0.55, 0.75])("go covers duty=%d, sinks, near, lift, step order, and continuity", (duty): void => {
    const height: number = 0.52;
    const stride: number = 0.16;
    const period: number = 2;
    const played = playActs({
      bodies: [ground, placeWalker({ id: "walker", legs: 6, height, speed: stride / period })],
      statements: [AutoMovieMotionLegs.go({
        id: "walks", from: STAGE_START, body: "walker", trunk: onPart("walker"),
        feet: TRIPODS, passes: 2, stride: { z: stride }, period, duty, lift: 0.02, sinks: 0.03, near: 0.015,
      })],
    });
    // 2 passes plus last foot phase 0.5 = 2.5 passes = 5 s.
    assertNear(played.second("walks/end"), 2.5 * period, "end");
    assertNear(played.frame("walker", null, period).position.y, height - 0.03, "sinks lowers trunk", 0.02);
    assertNear(played.frame("walker", null, 2.5 * period).position.z, stride * 2.5, "trunk advances by stride * passes", 0.02);
    // Foot0 swings in [0..1-duty] of pass 1; midpoint clears ground by lift.
    const swingMid: number = period * (1 + (1 - duty) / 2);
    const first: number = played.frame("walker", "foot0", swingMid).position.y;
    const later: number = played.frame("walker", "foot1", swingMid + 0.5 * period).position.y;
    assert.ok(first > 0.008, `foot0 lifts during swing at ${swingMid} (y=${first})`);
    // Foot1 (phase 0.5) swings half a pass later than foot0.
    assert.ok(later > 0.008, `foot1 swings in phase order (y=${later})`);
    // Continuity across pass boundary.
    const l = played.frame("walker", null, period, "left").position;
    const r = played.frame("walker", null, period).position;
    assertNear(distanceOf(l, r), 0, "trunk continuity across pass join", 0.005);
  });
});
