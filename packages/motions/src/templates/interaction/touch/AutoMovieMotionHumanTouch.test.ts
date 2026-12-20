import assert from "node:assert/strict";
import { test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanTouch as Touch } from "./AutoMovieMotionHumanTouch";

const timing = { approach: 0.4, hold: 0.2, withdraw: 0.3 };
const location = { file: "AutoMovieMotionHumanTouch.test.ts", line: 28, column: 19 };

test("both palms meet on one clock even after unequal prefixes", () => {
  const compiler = motionSession();
  const participants = [
    { performer: "ada", action: "offer", role: "initiator", side: "right" },
    { performer: "ben", action: "answer", role: "responder", side: "right" },
  ] as const;
  // Initiator faces +Z, fingers up. The meeting supplies the opposed frame.
  const at = {
    type: "world",
    transform: {
      position: { x: 0, y: 1.5, z: 0.5 },
      rotation: { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2, w: 0 },
    },
  } as const;
  const tracks = AutoMovieMotionHumanChain.together(participants.map((row) => ({
    chain: AutoMovieMotionHumanChain.subject(row.performer).play({
      id: "prefix", location,
      ...Touch.handOnHeart({ ...timing, hold: row.role === "initiator" ? 0.3 : 2 }),
    }),
    playing: {
      id: row.action, location,
      ...Touch.highFive({ ...timing, at, participants, role: row.role, kind: "highFive", width: 0.08 }),
    },
  })));
  for (const track of tracks) {
    const action = track.actions[1];
    assert.ok(action?.program.type === "program");
    const result = compiler.motion.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const actor = action.bindings[0];
    assert.ok(actor?.type === "human");
    const reach = actor.binding?.groups?.contact?.[1];
    assert.ok(reach?.type === "reachArm");
    const stage = reach.props.stages[0];
    assert.ok(stage?.type === "goal" && stage.goal.target.type === "meeting");
    assert.equal(stage.goal.target.role, action.role);
    assert.equal(stage.goal.align, "frame");
    const meeting = stage.goal.target.meeting;
    assert.ok("at" in meeting);
    assert.deepEqual(meeting.at, at);
    assert.equal(stage.start, "meet");
    assert.equal(stage.end, "rebound");
    assert.equal(stage.touch, true);
    assert.equal(actor.binding?.partners?.length, 1);
  }
});

test("a staged miss follows a moving site without a touch demand", () => {
  const target = { type: "site", entity: "ben", site: "palmLeft" } as const;
  const miss = { position: { x: 0, y: 0.03, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const play = Touch.touch({ ...timing, hands: [{ side: "left", surface: "palm", target, miss }] });
  const reach = play.binding?.groups?.contact?.[0];
  assert.ok(reach?.type === "reachArm");
  const stage = reach.props.stages[0];
  assert.ok(stage?.type === "goal");
  assert.equal(stage.touch, undefined);
  assert.deepEqual(stage.goal.offset, miss);
  assert.equal(stage.goal.track, "live");
  const compiler = motionSession();
  for (const row of [play, Touch.kiss({ ...timing, target }), Touch.blownKiss(timing),
    Touch.blownKissSend({ ...timing, to: target })]) {
    const [action] = AutoMovieMotionHumanChain.subject("ada").play({ ...row, id: row.name, location }).actions;
    assert.ok(action?.program.type === "program");
    const result = compiler.motion.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  }
});
