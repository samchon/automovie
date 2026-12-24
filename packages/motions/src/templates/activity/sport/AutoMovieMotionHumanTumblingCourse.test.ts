import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanGymnastics,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanTumblingCourse as Course } from "./AutoMovieMotionHumanTumblingCourse";

/** A station's place in shares, without a length in metres. */
function placed(target: IAutoMovieMotionFrameTarget): Pick<IAutoMovieMotionFrameTargetProportional, "x" | "z" | "yaw"> {
  assert.ok(target.type === "proportional");
  for (const way of [target.x, target.z]) assert.equal(way?.metres, undefined);
  const { x, z, yaw } = target;
  return { ...(x === undefined ? {} : { x }), ...(z === undefined ? {} : { z }), ...(yaw === undefined ? {} : { yaw }) };
}

function seconds(course: IAutoMovieMotionHumanGymnastics.IContactCourse): number {
  return course.kick.seconds + course.handsDown.seconds + course.inverted.seconds + course.feetDown.seconds + course.relax.seconds;
}

test("a cartwheel to the right is the mirror image of one to the left", () => {
  const left = Course.cartwheel({ lead: "left" });
  const right = Course.cartwheel({ lead: "right" });
  assert.deepEqual(placed(left.hands.left), { x: { shares: { stature: 0.4 } } });
  assert.deepEqual(placed(right.hands.right), { x: { shares: { stature: -0.4 } } });
  assert.deepEqual(placed(left.hands.right), { x: { shares: { stature: 0.6 } } });
  assert.deepEqual(placed(right.hands.left), { x: { shares: { stature: -0.6 } } });
  assert.deepEqual(placed(left.feet.left), { x: { shares: { stature: 0.95, shoulderHalfWidth: 0.75 } } });
  assert.deepEqual(placed(right.feet.right), { x: { shares: { stature: -0.95, shoulderHalfWidth: -0.75 } } });
  for (const beat of ["kick", "handsDown", "inverted", "firstHandUp", "firstFootDown", "feetDown", "relax"] as const) {
    const [a, b] = [left[beat].posture, right[beat].posture];
    assert.deepEqual([a.pitch, a.roll + 0, a.yaw + 0], [b.pitch, -b.roll + 0, -b.yaw + 0], beat);
    assert.deepEqual(a.joints.leftUpperLeg, b.joints.rightUpperLeg, beat);
    assert.deepEqual(a.joints.rightUpperLeg, b.joints.leftUpperLeg, beat);
    assert.deepEqual(a.joints.leftUpperArm, b.joints.rightUpperArm, beat);
  }
});

test("a skill begins between the soles unless a place is given", () => {
  const from: IAutoMovieMotionFrameTarget = { type: "site", entity: "mat", site: "start" };
  for (const skill of [Course.cartwheel, Course.roundOff, Course.frontHandspring]) {
    const here: IAutoMovieMotionFrameTarget = skill({ lead: "left" }).hands.left;
    const there: IAutoMovieMotionFrameTarget = skill({ lead: "left", from }).hands.left;
    assert.ok(here.type === "proportional" && there.type === "proportional");
    assert.deepEqual(here.of, {
      type: "between", a: { type: "site", site: "soleLeft" }, b: { type: "site", site: "soleRight" }, axes: "root",
    });
    assert.deepEqual(there, { ...here, of: from });
  }
});

test("a round-off lands turned with each foot across the line, and a handspring ahead", () => {
  const turned = Course.roundOff({ lead: "right" });
  const ahead = Course.frontHandspring({ lead: "right" });
  assert.deepEqual(turned.hands, ahead.hands);
  assert.deepEqual(placed(ahead.feet.left), { x: { shares: { shoulderHalfWidth: 0.75 } }, z: { shares: { stature: 1.3 } } });
  assert.deepEqual(placed(turned.feet.right), { ...placed(ahead.feet.left), yaw: 180 });
  assert.equal(turned.feetDown.posture.yaw, 180);
  assert.equal(ahead.feetDown.posture.yaw, 0);
});

test("a vault bears on the given box and mat at the performer's own breadth", () => {
  const box: IAutoMovieMotionFrameTarget = { type: "site", entity: "horse", site: "top" };
  const mat: IAutoMovieMotionFrameTarget = { type: "site", entity: "mat", site: "surface" };
  const vault = Course.handspringVault({ box, mat });
  for (const [side, way] of [["left", 1], ["right", -1]] as const) {
    assert.deepEqual(vault.hands[side], { type: "proportional", of: box, axes: "of", x: { shares: { shoulderHalfWidth: way } } });
    assert.deepEqual(vault.feet[side], { type: "proportional", of: mat, axes: "of", x: { shares: { shoulderHalfWidth: way * 0.75 } } });
  }
});

test("the seconds of a beat are replaced alone", () => {
  const usual = Course.frontHandspring({ lead: "left" });
  const slow = Course.frontHandspring({ lead: "left", seconds: { kick: 0.6 } });
  assert.equal(slow.kick.seconds, 0.6);
  assert.equal(Math.abs(seconds(slow) - seconds(usual) - 0.3) < 1e-12, true);
  assert.deepEqual({ ...slow, kick: usual.kick }, usual);
});
