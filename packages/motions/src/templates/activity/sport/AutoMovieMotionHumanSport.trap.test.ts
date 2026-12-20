import type { IAutoMovieMotionHumanExerciseKey } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSport as Sport } from "./AutoMovieMotionHumanSport";

test("the sternum reaches the supplied exterior point before the ball drops", () => {
  const point = { x: 0, y: 1.23, z: 0.16 };
  const play = Sport.chestTrap({ ball: "ball", point, impact: 0.28, recovery: 0.4 });
  const [reach, ball] = play.binding?.groups?.trap ?? [];
  assert.ok(reach?.type === "trunkLean" && ball?.type === "custodyStrike");
  const goal = reach.props.within?.[0];
  assert.ok(goal?.target.type === "world");
  assert.deepEqual(goal.target.transform.position, point);
  assert.deepEqual(goal.effector, { type: "chest" });
  assert.deepEqual(ball.props.effector, goal.effector);
  assert.equal(ball.props.time, "trap");
  assert.deepEqual(ball.props.aim, { type: "deflect", restitution: 0 });
});

test("a left thigh receives the ball while the right sole keeps its entry bearing", () => {
  const upright = { yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {} };
  const raised: IAutoMovieMotionHumanExerciseKey.IKey = { ...upright, joints: { leftUpperLeg: [48, 0, 0] } };
  const play = Sport.thighTrap({
    side: "left", ball: "ball", share: 0.55,
    gather: { seconds: 0.025, posture: upright },
    lift: { seconds: 0.04, posture: raised },
    receive: { seconds: 0.015, posture: raised },
    lower: { seconds: 0.24, posture: upright },
    settle: { seconds: 0.24, posture: upright },
  });
  const stance = play.binding?.operands?.stance;
  const ball = play.binding?.operands?.ball;
  assert.ok(stance?.type === "support" && ball?.type === "custodyStrike");
  const contacts = stance.props.contacts ?? [];
  assert.deepEqual(contacts[0], { effector: { type: "foot", side: "right" } });
  assert.deepEqual(contacts[2]?.target, { type: "site", site: "soleLeft" });
  assert.deepEqual(stance.props.keys?.[2], { time: "trap", posture: raised });
  assert.deepEqual(ball.props.effector, {
    type: "segment", link: "leftUpperLeg", face: "front", share: 0.55,
  });
  assert.deepEqual(ball.props.aim, { type: "deflect", restitution: 0 });
});
