import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanGuard } from "./AutoMovieMotionHumanGuard";

function mark(site: string): IAutoMovieMotionFrameTarget {
  return { type: "site", entity: "marks", site };
}

test("the entered lead selects the two landing targets, their order and the shoulder turn", () => {
  const [feet, neck, shoulders] = AutoMovieMotionHumanGuard.take({
    start: "start", time: "land", end: "set", holdEnd: "end",
    targets: {
      left: { lead: mark("a"), rear: mark("b"), turn: -20 },
      right: { lead: mark("c"), rear: mark("d"), turn: 15 },
    },
    depth: 0.05, lift: { stature: 0.02 }, tuck: 10, bounce: { share: 0.25, rate: 1 },
  });
  assert.ok(feet?.type === "sided" && shoulders?.type === "sided");
  assert.deepEqual(feet.by, { type: "stance", foot: "lead" });
  assert.ok(neck?.type === "add");
  assert.deepEqual(neck.props.angles.neck, [10, 0, 0]);
  for (const side of ["left", "right"] as const) {
    const steps: IAutoMovieMotionHumanOperand<string> = feet[side];
    const turn: IAutoMovieMotionHumanOperand<string> = shoulders[side];
    assert.ok(steps.type === "footwork" && turn.type === "trunkTurn");
    const left = side === "left";
    assert.deepEqual(steps.props.lift, { stature: 0.02 });
    assert.deepEqual(steps.props.steps, [
      { side: left ? "right" : "left", leave: "start", time: "land", point: "sole", target: mark(left ? "b" : "d") },
      { side, leave: "land", time: "set", point: "sole", target: mark(left ? "a" : "c") },
    ]);
    assert.deepEqual(turn.props.by, { type: "yaw", degrees: left ? -20 : 15 });
  }
});

test("holding the rear glove leaves the leading arm free", () => {
  const left = { fist: mark("left"), elbow: mark("elbowLeft") };
  const right = { fist: mark("right"), elbow: mark("elbowRight") };
  const arm = AutoMovieMotionHumanGuard.hold({
    start: "start", ready: "raised", end: "end", lead: "right", hand: "rear",
    targets: { left: { lead: left, rear: right }, right: { lead: right, rear: left } },
  });
  assert.ok(arm.type === "reachArm");
  assert.equal(arm.props.side, "left");
  assert.deepEqual(arm.props.elbow, { type: "pole", target: left.elbow });
  const [reach] = arm.props.stages;
  assert.ok(reach?.type === "goal");
  assert.equal(reach.start, "raised");
  assert.deepEqual(reach.goal.target, left.fist);
  assert.equal(reach.goal.track, "live");
});
