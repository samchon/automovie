import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTargetSite } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readExercise } from "../../../internal/test/motions/readExercise";
import { AutoMovieMotionHumanBar } from "./AutoMovieMotionHumanBar";
import { AutoMovieMotionHumanHang as Hang } from "./AutoMovieMotionHumanHang";

const SET = {
  count: 2, pause: 0.4, tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0.5, concentricDuration: 1 },
} as const;
const EASED = { ...SET, enter: 1, release: 1 } as const;
const BAR: IAutoMovieMotionFrameTargetSite = { type: "site", entity: "bar", site: "bar" };
const HANDLES = {
  left: { type: "site", entity: "station", site: "barLeft" }, right: { type: "site", entity: "station", site: "barRight" },
} as const satisfies Record<string, IAutoMovieMotionFrameTargetSite>;

describe("AutoMovieMotionHumanHang", () => {
  test("a hanging set takes the grip from the floor, hangs from both hands and comes back to its feet", () => {
    for (const play of [
      Hang.hangingLegRaise({ ...EASED, bar: BAR, width: 0.5 }), Hang.neutralPullUp({ ...EASED, handles: HANDLES }),
    ]) {
      const set = readExercise(play);
      assert.deepEqual(set.bears("start", "entering"), ["left foot", "right foot"]);
      assert.deepEqual(set.bears("concentricStart1", "release"), ["left hand", "right hand"]);
      assert.deepEqual(set.bears("leaving", "end"), ["left foot", "right foot"]);
    }
  });

  test("a set entered in the hang never touches the floor and ends in it", () => {
    const play = Hang.hangingLegRaise({ ...SET, bar: BAR, width: 0.5 });
    assert.deepEqual(readExercise(play).bears("start", "end"), ["left hand", "right hand"]);
    const stance = play.binding?.operands?.stance;
    assert.ok(stance?.type === "support");
    assert.equal(stance.props.ends, "hanging");
  });

  test("the pull takes the concentric seconds and the way down the eccentric ones", () => {
    const set = readExercise(Hang.neutralPullUp({ ...SET, handles: HANDLES }));
    assert.equal(set.seconds("top1"), 1);
    assert.equal(Number((set.seconds("bottom1") - set.seconds("eccentricStart1")).toFixed(9)), 1.5);
  });

  test("an inverted row bears on both heels and both hands under the bar", () => {
    const set = readExercise(Hang.invertedRow({ ...EASED, bar: BAR, width: 0.6 }));
    assert.deepEqual(set.bears("start", "entering"), ["back", "pelvis"]);
    assert.deepEqual(set.bears("concentricStart1", "release"), ["left foot", "left hand", "right foot", "right hand"]);
    assert.deepEqual(set.bears("leaving", "end"), ["back", "pelvis"]);
  });

  test("the palms face one another across the handles, with the fingers over them", () => {
    const set = readExercise(Hang.neutralPullUp({ ...SET, handles: HANDLES }));
    // The overhand grip says which axes of a hand point where: its palm goes ahead of the
    // performer there, along +Z, and its fingers go up, along +Y.
    const overhand = AutoMovieMotionHumanBar.grips({ bar: BAR, width: 0.5, grip: "overhand" });
    for (const [side, inward] of [["left", -1], ["right", 1]] as const) {
      const known = overhand[side];
      assert.ok("type" in known && known.type === "offset");
      const toHand = AutoMovieGeometryQuaternion.inverse(known.transform.rotation);
      const palm = AutoMovieGeometryQuaternion.rotateVector(toHand, { x: 0, y: 0, z: 1 });
      const fingers = AutoMovieGeometryQuaternion.rotateVector(toHand, { x: 0, y: 1, z: 0 });
      const grip = set.contacts.find(({ effector }) => effector.type === "hand" && effector.side === side)?.target;
      assert.ok(grip !== undefined && "type" in grip && grip.type === "offset");
      const { rotation } = grip.transform;
      near(AutoMovieGeometryQuaternion.rotateVector(rotation, palm), { x: inward, y: 0, z: 0 });
      near(AutoMovieGeometryQuaternion.rotateVector(rotation, fingers), { x: 0, y: 1, z: 0 });
    }
  });
});

function near(actual: { x: number; y: number; z: number }, expected: { x: number; y: number; z: number }): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) < 1e-9, `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}
