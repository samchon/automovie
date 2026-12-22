import type { IAutoMovieMotionHumanPlay, IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanSecondary } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanSecondary";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMat } from "../../activity/exercise/AutoMovieMotionHumanMat";
import { AutoMovieMotionHumanExchange } from "../../interaction/handling/AutoMovieMotionHumanExchange";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

function occurrence(
  subject: string,
  play: IAutoMovieMotionHumanPlay,
): IAutoMovieMotionPerformance.IAction {
  const [action] = AutoMovieMotionHumanChain.subject(subject).play({
    id: play.name, ...play,
    location: { file: "AutoMovieMotionHumanEveryday.declarations.test.ts", line: 17, column: 20 },
  }).actions;
  assert.ok(action?.program.type === "program");
  const program = motionSession().motion.author.program(action.program);
  if (!program.success) assert.fail(JSON.stringify(program.errors));
  return action;
}

test("standing keeps sway for admission and breathing keeps the authored exertion", () => {
  const actor = occurrence("a", AutoMovieMotionHumanEveryday.stand({ hold: 2, sway: -1 })).bindings[0];
  assert.ok(actor?.type === "human");
  assert.deepEqual(actor.binding?.operands?.stance, { type: "stand", props: { sway: -1 } });
  const exertion = [{ start: 1, end: 2, level: 1 }];
  assert.deepEqual(AutoMovieMotionHumanSecondary.breath({ rate: 15, exertion }), {
    type: "breath", rate: 15, exertion,
  });
});

test("palms meet at the authored frame and release together", () => {
  const site = { type: "world", transform: movementRig.ORIGIN } as const;
  const actor = occurrence("a", AutoMovieMotionHumanEveryday.gesture({
    kind: "palmsTogether", site, hold: 0.5,
  })).bindings[0];
  assert.ok(actor?.type === "human");
  const meet = actor.binding?.groups?.stroke?.[0];
  assert.ok(meet?.type === "reachBoth");
  const [left] = meet.props.left.stages;
  const [right] = meet.props.right.stages;
  assert.ok(left?.type === "goal" && right?.type === "goal");
  assert.deepEqual(right.goal.target, { type: "site", site: "palmLeft" });
  assert.deepEqual([left.start, left.end, right.start, right.end],
    ["strokeStart", "retract", "strokeStart", "retract"]);
  assert.equal(actor.binding?.timing?.phases[2]?.length, 0.5);
});

test("a declined handshake has a shared clock and one reaching hand", () => {
  const offer = occurrence("a", AutoMovieMotionHumanExchange.handshake({
    subject: "a", partner: "b", hand: "right", outcome: "offer", hold: 1,
  }));
  const refuse = occurrence("b", AutoMovieMotionHumanExchange.handshake({
    subject: "b", partner: "a", hand: "right", outcome: "refuse", hold: 1,
  }));
  assert.equal(offer.role, "initiator");
  assert.equal(refuse.role, "responder");
  const a = offer.bindings[0];
  const b = refuse.bindings[0];
  assert.ok(a?.type === "human" && b?.type === "human");
  assert.deepEqual(a.binding?.partners, [{ performer: "b", action: "handshake", role: "responder" }]);
  assert.deepEqual(b.binding?.partners, [{ performer: "a", action: "handshake", role: "initiator" }]);
  assert.equal(a.binding?.groups?.reach?.length, 1);
  assert.deepEqual(b.binding?.groups, { reach: [], clasp: [] });
  assert.deepEqual(a.binding?.groups?.clasp, []);
});

test("handshake forwards explicit transport pace, seconds and optional meeting.at for offer/refuse", () => {
  const pace = { amount: 0.7, seconds: 1 };
  const at = {
    type: "world" as const,
    transform: { position: { x: 0, y: 1.0, z: 0.42 }, rotation: movementRig.ORIGIN.rotation },
  };
  const play = AutoMovieMotionHumanExchange.handshake({
    subject: "a", partner: "b", hand: "right", outcome: "offer", hold: 1,
    at, approach: pace, release: 0.4,
  });
  occurrence("a", play);
  const timing = play.law.timing;
  assert.ok(timing.type === "agreed");
  const phases = timing.roles.initiator?.props.phases ?? [];
  assert.ok(typeof phases[0]?.length === "object" && phases[0].length.type === "transport");
  assert.deepEqual(phases[0].length.pace, pace);
  assert.equal(phases[3]?.length, 0.4);
  const reachOp = play.binding?.groups?.reach?.[0];
  assert.ok(reachOp?.type === "reachArm");
  const stage = reachOp.props.stages[0];
  assert.ok(stage?.type === "goal" && stage.goal.target.type === "meeting");
  assert.equal(stage.goal.target.meeting.kind, "handshake");
  assert.deepEqual(stage.goal.target.meeting.at, at);
});

test("incline and decline push-ups declare bilateral proportional bench spacing and exit foot lift", () => {
  const base = {
    lead: "right" as const, palms: 0.4, stepBack: 0.4, plank: 0.3, footLift: 0.08,
    count: 1, lower: 0.6, press: 0.6, elbow: 90,
    exit: { stepIn: 0.4, crouch: 0.3, stand: 0.5 },
  };
  const incline = AutoMovieMotionHumanMat.pushUp({
    ...base, variant: "incline", on: { kind: "prop", subject: "bench", point: "surface" },
  });
  const inclineBody = incline.binding?.operands?.body;
  assert.ok(inclineBody?.type === "support");
  const inclineHands = (inclineBody.props.contacts ?? []).filter((c) => c.effector.type === "hand");
  assert.equal(inclineHands.length, 2);
  assert.deepEqual(inclineHands.map((c) => c.target), [
    {
      type: "proportional",
      of: { type: "site", entity: "bench", site: "surface" },
      axes: "heading",
      toward: { type: "root" },
      yaw: 180,
      x: { shares: { shoulderHalfWidth: -1 } },
    },
    {
      type: "proportional",
      of: { type: "site", entity: "bench", site: "surface" },
      axes: "heading",
      toward: { type: "root" },
      yaw: 180,
      x: { shares: { shoulderHalfWidth: 1 } },
    },
  ]);
  const exitSoles = (inclineBody.props.contacts ?? []).filter(
    (c) => c.effector.type === "foot" && c.effector.point === undefined && c.start !== undefined,
  );
  assert.deepEqual(exitSoles.map((c) => c.lift), [0.08, 0.08]);

  const decline = AutoMovieMotionHumanMat.pushUp({
    ...base, variant: "decline", on: { kind: "prop", subject: "backBench", point: "surface" },
  });
  const declineBody = decline.binding?.operands?.body;
  assert.ok(declineBody?.type === "support");
  const declineToes = (declineBody.props.contacts ?? []).filter(
    (c) => c.effector.type === "foot" && c.effector.point === "toe",
  );
  assert.deepEqual(declineToes.map((c) => c.target), [
    {
      type: "proportional",
      of: { type: "site", entity: "backBench", site: "surface" },
      axes: "heading",
      toward: { type: "root" },
      x: { shares: { hipHalfWidth: 1 } },
    },
    {
      type: "proportional",
      of: { type: "site", entity: "backBench", site: "surface" },
      axes: "heading",
      toward: { type: "root" },
      x: { shares: { hipHalfWidth: -1 } },
    },
  ]);
});

test("typing keeps a one-based pause and the score leaves valid string choices to kinematics", () => {
  const pauseAfter = { key: 1, duration: 0.4 };
  const actor = occurrence("a", AutoMovieMotionHumanEveryday.typeText({
    text: "ab", keyboard: "keys", pauseAfter,
  })).bindings[0];
  assert.ok(actor?.type === "human");
  assert.deepEqual(actor.binding?.operands?.keys, {
    type: "typing", props: { text: "ab", keyboard: "keys", pauseAfter, start: "start" },
  });
  const notes = [{ pitch: 52, time: 0.4, duration: 0.2 }];
  const strings = [{ site: "A", pitch: 45 }, { site: "D", pitch: 50 }];
  const score = AutoMovieMotionHumanHand.voice({
    instrument: { type: "fretted", fretPrefix: "fret", prop: "guitar", frets: 12, sound: "pluck", strings },
    start: "start", time: "ready", notes,
  });
  assert.deepEqual(score, {
    type: "voice",
    props: {
      instrument: { type: "fretted", fretPrefix: "fret", prop: "guitar", frets: 12, sound: "pluck", strings },
      start: "start", time: "ready", notes,
    },
  });
});
