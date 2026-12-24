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
      ...Touch.handOnHeart({ ...timing, side: "right", hold: row.role === "initiator" ? 0.3 : 2 }),
    }),
    playing: {
      id: row.action, location,
      ...Touch.highFive({ ...timing, at, participants, role: row.role, kind: "highFive", width: 0.08 }),
    },
  })));
  for (const track of tracks) {
    const action = track.actions[1];
    assert.ok(action?.program.type === "program");
    const result = compiler.motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const actor = action.bindings[0];
    assert.ok(actor?.type === "human");
    const reach = actor.binding?.groups?.contact?.find((op) => op.type === "reachArm");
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
  for (const row of [play, Touch.kiss({ ...timing, target }), Touch.blownKiss({ ...timing, side: "left" }),
    Touch.blownKissSend({ ...timing, side: "left", to: target })]) {
    const [action] = AutoMovieMotionHumanChain.subject("ada").play({ ...row, id: row.name, location }).actions;
    assert.ok(action?.program.type === "program");
    const result = compiler.motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  }
});

test("indexTip touch integrates reachArm pointing shape, authored delay and strokeEnd alias for repeated strokes", () => {
  const target = { type: "site", entity: "ben", site: "chestLeft" } as const;
  const away = {
    type: "offset",
    of: target,
    transform: { position: { x: 0, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  } as const;
  const effector = { type: "hand", side: "right", surface: "indexTip" } as const;
  const play = Touch.touch({
    ...timing,
    hands: [{
      ...effector,
      shape: "point",
      target,
      delay: 0.15,
      repeat: {
        count: 1,
        stroke: { type: "between", from: { effector, target }, to: { effector, target: away } },
      },
    }],
  });
  const ops = play.binding?.groups?.contact ?? [];
  assert.equal(ops.filter((op) => op.type === "handShape").length, 0);
  const reach = ops[0];
  assert.ok(reach?.type === "reachArm");
  assert.equal(reach.props.shape, "point");
  const stage = reach.props.stages[0];
  assert.ok(stage?.type === "goal");
  assert.equal(stage.goal.delay, 0.15);
  assert.deepEqual(play.binding?.timing?.names, { relax: "strokeEnd" });
});

test("highFive preserves authored kind in program name and agreed timing roles", () => {
  const participants = [
    { performer: "ada", action: "greet", role: "initiator", side: "right" },
    { performer: "ben", action: "greet", role: "responder", side: "right" },
  ] as const;
  for (const kind of ["highFive", "lowFive", "fistBump", "toast"] as const) {
    for (const role of ["initiator", "responder"] as const) {
      const play = Touch.highFive({ ...timing, kind, participants, role, width: 0.08 });
      assert.equal(play.name, kind);
      assert.ok(play.law.timing.type === "agreed");
      assert.equal(play.law.timing.act, kind);
      assert.equal(play.law.timing.roles.initiator?.action, kind);
      assert.equal(play.law.timing.roles.responder?.action, kind);
    }
  }
});
