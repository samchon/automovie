import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanLimits } from "./AutoMovieMotionHumanLimits";
import { AutoMovieMotionHumanPose } from "./AutoMovieMotionHumanPose";

test("a free exercise keeps lift relative to entry and a planted one retains contacts", () => {
  const shape = { pitch: 0, roll: 0, yaw: 0, joints: {} };
  const keys = [
    { time: "start", posture: { ...shape, lift: 0 } },
    { time: "top", posture: { ...shape, lift: 0.1 }, stop: true },
  ];
  const free = AutoMovieMotionHumanPose.exercise({ keys });
  assert.equal(free.type, "poseKeys");
  assert.equal(free.props.frame, "entry");
  assert.equal(free.props.keys[1]?.lift, 0.1);
  assert.equal(free.props.keys[1]?.stop, true);
  const planted = AutoMovieMotionHumanPose.exercise({
    keys, support: { contacts: [{ effector: { type: "foot", side: "left" } }] },
  });
  assert.equal(planted.type, "support");
  assert.deepEqual(planted.props.contacts, [{ effector: { type: "foot", side: "left" } }]);
  assert.deepEqual(planted.props.keys, keys);
});

test("root travel leaves the wrist overlay and elbow restriction independent", () => {
  const posture = {
    root: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {},
  };
  const keys = [
    { time: "start", posture },
    { time: "end", posture: { ...posture, root: { x: 0, y: 0.4, z: 1 } } },
  ];
  assert.deepEqual(AutoMovieMotionHumanPose.root({ keys }).props.channels, ["root"]);
  assert.deepEqual(AutoMovieMotionHumanPose.keys({ keys }).props, { keys });
  const angles = AutoMovieMotionHumanPose.add({
    start: "raise", end: "hold", angles: { leftHand: [25, -10, 0] },
  });
  assert.deepEqual(angles.props.angles, { leftHand: [25, -10, 0] });
  const cast = {
    flexion: { minimum: 0, maximum: 30 },
    abduction: { minimum: 0, maximum: 0 },
    twist: { minimum: -45, maximum: 45 },
  };
  const props = { start: "cast", end: "free", joints: { leftLowerArm: cast } };
  assert.deepEqual(AutoMovieMotionHumanLimits.narrow(props), { type: "jointLimits", props });
});
