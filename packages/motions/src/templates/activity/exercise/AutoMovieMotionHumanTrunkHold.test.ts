import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readExercise } from "../../../internal/test/motions/readExercise";
import { AutoMovieMotionHumanTrunkHold as TrunkHold } from "./AutoMovieMotionHumanTrunkHold";

const SET = {
  count: 2, pause: 0.4, enter: 1, release: 1,
  tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0.5, concentricDuration: 1 },
} as const;
const EDGE: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "bench", site: "edge" };

describe("AutoMovieMotionHumanTrunkHold", () => {
  test("a plank leaves the chest for both arms and both toes, stays there for the hold and comes back", () => {
    const hold = readExercise(TrunkHold.forearmPlank({ enter: 1, hold: 20, release: 1 }));
    assert.deepEqual(hold.bears("start", "entering"), ["chest"]);
    assert.deepEqual(hold.bears("held", "release"), ["left foot", "left hand", "right foot", "right hand"]);
    assert.deepEqual(hold.bears("leaving", "end"), ["chest"]);
    assert.equal(hold.seconds("release") - hold.seconds("held"), 20);
  });

  test("a hold without a way down stays held to its end", () => {
    const plank = TrunkHold.forearmPlank({ enter: 1, hold: 5 });
    const hold = readExercise(plank);
    assert.equal(hold.bears("held", "end").length, 4);
    assert.equal(hold.seconds("end"), 6);
    const stance = plank.binding?.operands?.stance;
    assert.ok(stance?.type === "support");
    assert.equal(stance.props.ends, "leaning");
  });

  test("the hollow hold and the dead bug never leave the back, and the superman never leaves the front", () => {
    for (const [play, on] of [
      [TrunkHold.hollowHold({ enter: 1, hold: 5, release: 1 }), ["back", "pelvis"]],
      [TrunkHold.deadBug({ ...SET, side: "left" }), ["back", "pelvis"]],
      [TrunkHold.superman(SET), ["chest"]],
    ] as const) assert.deepEqual(readExercise(play).bears("start", "end"), on);
  });

  test("a dead bug changes sides with every repetition and starts on the side it is given", () => {
    for (const side of ["left", "right"] as const) {
      const set = readExercise(TrunkHold.deadBug({ ...SET, side }));
      assert.equal(set.key("bottom1").mirrored ?? false, side === "left");
      assert.equal(set.key("bottom2").mirrored ?? false, side === "right");
    }
  });

  test("a superman rises for the concentric seconds, stays up for the pause and goes down for the eccentric ones", () => {
    const set = readExercise(TrunkHold.superman(SET));
    const lasts = (from: string, to: string): number => set.seconds(to) - set.seconds(from);
    assert.deepEqual(
      [lasts("concentricStart1", "top1"), lasts("top1", "eccentricStart1"), lasts("eccentricStart1", "bottom1"), lasts("bottom1", "concentricStart2")]
        .map((seconds) => Number(seconds.toFixed(9))),
      [1, 0.4, 1.5, 0.5],
    );
  });

  test("a bench dip takes the hips off the bench for both hands and both heels and sits down again", () => {
    const set = readExercise(TrunkHold.benchDip({ ...SET, bench: EDGE }));
    assert.deepEqual(set.bears("entering", "leaving"), ["left foot", "left hand", "right foot", "right hand"]);
    assert.ok(set.bears("start", "entering").includes("pelvis"));
    assert.ok(set.bears("leaving", "end").includes("pelvis"));
  });

  test("the author's depth and legs reach the elbows and the heels", () => {
    const shallow = readExercise(TrunkHold.benchDip({ ...SET, bench: EDGE, depth: 50, legs: 0.5 }));
    const { posture } = shallow.key("bottom1");
    assert.ok(typeof posture === "object" && "joints" in posture);
    assert.deepEqual([posture.joints?.leftLowerArm, posture.joints?.rightLowerArm], [{ flexion: 50 }, { flexion: 50 }]);
    const heels = shallow.contacts.filter(({ effector }) => effector.type === "foot");
    assert.equal(heels.length, 2);
    for (const { target } of heels) {
      assert.ok(target !== undefined && "type" in target && target.type === "proportional");
      assert.deepEqual(target.z, { shares: { thigh: 0.5, shank: 0.5 } });
    }
  });
});
