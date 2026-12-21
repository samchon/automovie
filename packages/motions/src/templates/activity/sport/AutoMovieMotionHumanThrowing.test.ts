import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanThrowing } from "./AutoMovieMotionHumanThrowing";

function occurrence(id: string, play: AutoMovieMotionHumanThrowing.IPlay): IAutoMovieMotionPerformance.IAction {
  const [action] = AutoMovieMotionHumanChain.subject(id).play({
    ...play, id: play.name,
    location: { file: "AutoMovieMotionHumanThrowing.test.ts", line: 10, column: 20 },
  }).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return action;
}

test("the catch reads the same named launch for its clock and its two palms", (): void => {
  const pass = occurrence("server", AutoMovieMotionHumanThrowing.pass({
    side: "right", ball: "ball", deliver: 0.2, recover: 0.2, follow: 0.2,
    velocity: { x: 0, y: 1, z: 5 },
    release: { position: { x: -0.2, y: 1.2, z: 0.35 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }));
  const server = pass.bindings[0];
  assert.ok(server?.type === "human");
  const launch = server.binding?.operands?.launch;
  assert.ok(launch?.type === "custodyLaunch");
  assert.deepEqual(launch.props.aim, { type: "velocity", velocity: { x: 0, y: 1, z: 5 } });
  assert.equal(launch.props.time, "release");
  assert.deepEqual(server.binding?.groups?.release, [
    { type: "handShape", props: { side: "right", shape: "flat", start: "release" } },
  ]);

  const partner = { performer: server.performer, action: pass.id };
  const caught = occurrence("receiver", AutoMovieMotionHumanThrowing.catchObject({
    partner, ball: "ball", intercept: 0.4, give: 0.3,
  }));
  const receiver = caught.bindings[0];
  assert.ok(receiver?.type === "human");
  assert.deepEqual(receiver.binding?.operands?.catch, {
    type: "intercept",
    props: {
      prop: "ball", against: partner, receiver: { type: "palms" },
      after: 0.4, start: "start", time: "contact", end: "end",
    },
  });
  assert.deepEqual(receiver.binding?.timing, {
    names: { end: "held" },
    phases: [
      {
        name: "approach", fixed: true, event: false,
        length: { type: "operation", operation: { type: "input", name: "catch" }, end: "caught" },
      },
      { name: "contact", length: 0.3, fixed: true },
    ],
  });
});

test("one hand receives a launched apple and a worn pocket receives a grounder", (): void => {
  const partner = { performer: "picker", action: "ky-throw" };
  const catchAction = occurrence("receiver", AutoMovieMotionHumanThrowing.catchObject({
    partner, hand: "right", ball: "apple", intercept: 0.5, give: 1.15,
  }));
  const binding = catchAction.bindings[0];
  assert.ok(binding?.type === "human");
  const grip = binding.binding?.operands?.catch;
  assert.ok(grip?.type === "intercept");
  assert.deepEqual(grip.props.against, partner);
  assert.equal(grip.props.after, 0.5);
  assert.deepEqual(grip.props.receiver, { type: "grip", side: "right" });

  const hit = { performer: "batter", action: "hit" };
  const fielder = occurrence("fielder", AutoMovieMotionHumanThrowing.fieldGrounder({
    side: "left", set: 0.6, hold: 1.8, relax: 0.5, knee: 55, pitch: 30,
    grounder: { partner: hit, ball: "baseball", glove: "fielder-glove", after: 0.47 },
  }));
  const field = fielder.bindings[0];
  assert.ok(field?.type === "human");
  const receive = field.binding?.operands?.receive;
  assert.ok(receive?.type === "intercept");
  assert.equal(receive.props.time, "ready");
  assert.equal(receive.props.after, 0.47);
  assert.deepEqual(receive.props.against, hit);
  assert.deepEqual(receive.props.receiver, {
    type: "pocket", side: "left",
    target: { type: "worn", prop: "fielder-glove", site: "pocket" },
  });
});

test("one crossing request drives both the approach clock and the receiver", () => {
  const partner = { performer: "a", action: "delivery" };
  const intercept = { type: "crossing", point: { x: 0, y: 1.25, z: 3 } } as const;
  for (const receiver of [{ hand: "left" }, {}] as const) {
    const action = occurrence("b", AutoMovieMotionHumanThrowing.catchObject({
      ball: "ball", give: 0.2, partner, intercept, ...receiver,
    }));
    const row = action.bindings[0];
    assert.ok(row?.type === "human");
    const take = row.binding?.operands?.catch;
    assert.ok(take?.type === "intercept");
    assert.deepEqual(take.props.against, partner);
    assert.deepEqual(take.props.after, intercept);
    assert.deepEqual(row.binding?.timing?.phases[0]?.length, {
      type: "operation", operation: { type: "input", name: "catch" }, end: "caught",
    });
    assert.equal(row.binding?.timing?.phases[1]?.length, 0.2);
  }
});
