import type { AutoMovieHumanSide, IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readExercise } from "../../../internal/test/motions/readExercise";
import { AutoMovieMotionHumanOneLeg as OneLeg } from "./AutoMovieMotionHumanOneLeg";

const SET = {
  count: 2, pause: 0.4, tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0.5, concentricDuration: 1 },
} as const;
const STEP = { ...SET, step: 0.6, lift: 0.05 } as const;
const EASED = { ...SET, enter: 1, release: 1 } as const;
const BENCH: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "bench", site: "surface" };
const BOX: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "box", site: "surface" };
const SIDES = [["left", "right"], ["right", "left"]] as const satisfies readonly (readonly [AutoMovieHumanSide, AutoMovieHumanSide])[];

describe("AutoMovieMotionHumanOneLeg", () => {
  test("a reverse lunge carries the step on the front foot alone and lowers over both", () => {
    for (const [front] of SIDES) {
      const set = readExercise(OneLeg.reverseLunge({ ...STEP, side: front }));
      for (const n of [1, 2]) {
        assert.deepEqual(set.bears(`stepOut${n}`, `eccentricStart${n}`), [`${front} foot`]);
        assert.deepEqual(set.bears(`eccentricStart${n}`, `bottom${n}`), ["left foot", "right foot"]);
        assert.deepEqual(set.bears(`stepIn${n}`, `top${n}`), [`${front} foot`]);
        assert.equal(set.bears(`top${n}`, n === 1 ? "stepOut2" : "end").length, 2);
      }
    }
  });

  test("a lateral lunge steps with the leg that works", () => {
    for (const [works, stays] of SIDES) {
      const set = readExercise(OneLeg.lateralLunge({ ...STEP, side: works }));
      assert.deepEqual(set.bears("stepOut1", "eccentricStart1"), [`${stays} foot`]);
      assert.deepEqual(set.bears("stepIn1", "top1"), [`${stays} foot`]);
    }
  });

  test("a walking lunge swings the legs in turn and leaves the front foot where it stepped", () => {
    for (const [lead, trail] of SIDES) {
      const set = readExercise(OneLeg.walkingLunge({ ...STEP, side: lead }));
      assert.deepEqual(set.bears("stepOut1", "eccentricStart1"), [`${trail} foot`]);
      assert.deepEqual(set.bears("stepIn1", "top1"), [`${lead} foot`]);
      assert.deepEqual(set.bears("stepOut2", "eccentricStart2"), [`${lead} foot`]);
      assert.deepEqual(set.bears("stepIn2", "top2"), [`${trail} foot`]);
    }
  });

  test("alternating sides hand the work to the other leg in the second repetition", () => {
    const lunge = readExercise(OneLeg.reverseLunge({ ...STEP, side: "left", alternate: true }));
    assert.deepEqual([1, 2].map((n) => lunge.bears(`stepOut${n}`, `eccentricStart${n}`)), [["left foot"], ["right foot"]]);
    const step = readExercise(OneLeg.stepUp({ ...STEP, side: "left", alternate: true, box: BOX }));
    assert.deepEqual([1, 2].map((n) => step.bears(`concentricStart${n}`, `top${n}`)), [["left foot"], ["right foot"]]);
  });

  test("a step-up lifts and lowers on the lead leg alone, up for the concentric and down for the eccentric seconds", () => {
    for (const [lead, follows] of SIDES) {
      const set = readExercise(OneLeg.stepUp({ ...STEP, side: lead, box: BOX }));
      assert.deepEqual(set.bears("stepOut1", "concentricStart1"), [`${follows} foot`]);
      assert.deepEqual(set.bears("concentricStart1", "top1"), [`${lead} foot`]);
      assert.equal(set.bears("top1", "eccentricStart1").length, 2);
      assert.deepEqual(set.bears("eccentricStart1", "stepIn1"), [`${lead} foot`]);
      assert.deepEqual(set.bears("stepIn1", "bottom1"), [`${follows} foot`]);
      near(set.seconds("top1") - set.seconds("concentricStart1"), 1);
      near(set.seconds("stepIn1") - set.seconds("eccentricStart1"), 1.5);
    }
  });

  test("a split squat keeps the rear foot on the bench through the set and off it around it", () => {
    for (const [front, rear] of SIDES) {
      const set = readExercise(OneLeg.bulgarianSplitSquat({ ...EASED, side: front, bench: BENCH, lift: 0.08 }));
      assert.deepEqual(set.bears("entering", "eccentricStart1"), [`${front} foot`]);
      assert.equal(set.bears("eccentricStart1", "release").length, 2);
      assert.deepEqual(set.bears("release", "leaving"), [`${front} foot`]);
      const raised = set.contacts.filter(({ target }) => JSON.stringify(target)?.includes("bench"));
      assert.deepEqual(raised.map(({ effector, start, end }) => ["side" in effector && effector.side, start, end]), [
        [rear, "eccentricStart1", "release"],
      ]);
    }
  });

  test("the squat and the hinge on one leg stand on it alone from the first repetition to the last", () => {
    for (const [side] of SIDES)
      for (const play of [OneLeg.pistolSquat({ ...EASED, side }), OneLeg.singleLegDeadlift({ ...EASED, side })]) {
        const set = readExercise(play);
        assert.deepEqual(set.bears("eccentricStart1", "release"), [`${side} foot`]);
        assert.equal(set.bears("start", "entering").length, 2);
      }
  });

  test("a set entered on one leg needs no way in or out", () => {
    const set = readExercise(OneLeg.pistolSquat({ ...SET, side: "right" }));
    assert.deepEqual(set.bears("start", "end"), ["right foot"]);
    assert.equal(set.seconds("eccentricStart1"), 0);
  });

  test("a weight in each hand and a weight in one are both carried, and none is carried unasked", () => {
    const parts = (load?: OneLeg.ISet["load"]) => {
      const play = OneLeg.reverseLunge({ ...STEP, side: "left", ...(load === undefined ? {} : { load }) });
      readExercise(play);
      return JSON.stringify(play.binding?.operands);
    };
    const bare = parts();
    const one = parts({ prop: "bell", hand: "left" });
    const both = parts({ props: { left: "bellLeft", right: "bellRight" } });
    assert.ok(!bare.includes("bell"));
    assert.ok(one.includes("\"bell\""));
    assert.ok(both.includes("\"bellLeft\"") && both.includes("\"bellRight\""));
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
}
