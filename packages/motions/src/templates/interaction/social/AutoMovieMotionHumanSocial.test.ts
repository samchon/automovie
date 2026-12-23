import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSocial as Social } from "./AutoMovieMotionHumanSocial";

const timing = { approach: 0.5, hold: 1, withdraw: 0.3 };
const first = { performer: "ada", action: "offer" };
const second = { performer: "ben", action: "answer" };
const duet = { ...timing, first, second };

function admit(plays: readonly IAutoMovieMotionHumanPlay[]): void {
  const compiler = motionSession();
  for (const play of plays) {
    const [action] = AutoMovieMotionHumanChain.subject("actor").play({
      ...play, id: "interaction",
      location: { file: "AutoMovieMotionHumanSocial.test.ts", line: 17, column: 22 },
    }).actions;
    assert.ok(action?.program.type === "program");
    const result = compiler.motion.author.program(action.program);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
  }
}

test("two helpers take different wrists and follow the same walking occurrence", () => {
  const plays = Social.supportWalk({
    ...timing, helped: first, helper: second, second: { performer: "cam", action: "support" },
    route: { target: { type: "root", entity: "door" } },
    sites: {
      helper: { shoulder: "shoulderRight", wrist: "wristLeft", back: "backLeft" },
      second: { shoulder: "shoulderLeft", wrist: "wristRight", back: "backRight" },
    },
  });
  admit(plays);
  for (const [index, wrist] of [[1, "wristLeft"], [2, "wristRight"]] as const) {
    const link = plays[index].binding?.groups?.contact?.[0];
    assert.ok(link?.type === "meetingLink");
    assert.equal(link.props.anchor, first.action);
    assert.equal(link.props.holds[0]?.on.site, wrist);
    assert.equal(link.props.holds[1]?.kind, "bear");
    assert.equal(plays[index].binding?.partners?.length, 2);
  }
});

test("four glasses share a clock while each pair keeps its own rims", () => {
  const pair = (a: string, b: string) => ({
    width: 0.07,
    participants: [
      { performer: a, action: "toast", role: "initiator", side: "right", glass: { prop: a + "Cup", rim: "lip" } },
      { performer: b, action: "toast", role: "responder", side: "left", glass: { prop: b + "Cup", rim: "lip" } },
    ] as const,
  });
  const plays = Social.toastOfFour({ ...timing, first: pair("a", "b"), second: pair("c", "d") });
  admit(plays);
  assert.deepEqual(plays.map((play) => play.role), ["host", "guest", "third", "fourth"]);
  for (const [index, play] of plays.entries()) {
    assert.equal(play.binding?.partners?.length, 3);
    const reach = play.binding?.groups?.contact?.[1];
    assert.ok(reach?.type === "reachArm");
    const stage = reach.props.stages[0];
    assert.ok(stage?.type === "goal" && stage.goal.target.type === "meeting");
    assert.deepEqual(stage.goal.effector, { type: "held", prop: "abcd"[index] + "Cup", site: "lip" });
    assert.deepEqual(stage.goal.target.meeting.roles.map((row) => row.subject),
      index < 2 ? ["a", "b"] : ["c", "d"]);
  }
});

test("a hug reaches both back sites while a clasp leaves one arm free", () => {
  const hugs = Social.hug(duet);
  const clasps = Social.shoulderClasp(duet);
  const pumping = Social.thumbWrestle({
    ...duet, width: 0.08, count: 3, amplitude: 0.02, pumpSeconds: 0.75,
  });
  admit([...hugs, ...clasps, ...pumping]);
  for (const play of pumping) {
    const clock = play.law.timing;
    assert.ok(clock.type === "agreed");
    const phases = clock.roles.first?.props.phases;
    assert.deepEqual(phases?.map(({ name, length }) => [name, length]), [
      ["approach", 0.5],
      ["clasp", { type: "split", of: 1, lead: 0.75, exact: true, take: "lead" }],
      ["shakeEnd", { type: "split", of: 1, lead: 0.75, exact: true, take: "rest" }],
      ["release", 0.3],
    ]);
  }
  assert.equal(hugs[0].binding?.groups?.contact?.length, 2);
  assert.equal(clasps[1].binding?.groups?.contact?.length, 1);
});

test("fistBump, lowFive, pinkyPromise and toast keep exact agreed action ids", () => {
  const participants = [
    { performer: "ada", action: "greet", role: "initiator", side: "right" },
    { performer: "ben", action: "greet", role: "responder", side: "right" },
  ] as const;
  const spec = { ...timing, participants, width: 0.08 };
  const cases: readonly [string, IAutoMovieMotionHumanPlay][] = [
    ["fistBump", Social.fistBump({ ...spec, role: "initiator" })],
    ["lowFive", Social.lowFive({ ...spec, role: "initiator" })],
    ["pinkyPromise", Social.pinkyPromise({
      ...timing, participants, ...Social.PINKY_PROMISE, role: "initiator",
    })],
    ["toast", Social.toast(spec)[0]],
  ];
  admit(cases.map(([, play]) => play));
  for (const [expected, play] of cases) {
    assert.equal(play.name, expected);
    assert.ok(play.law.timing.type === "agreed");
    assert.equal(play.law.timing.act, expected);
    assert.equal(play.law.timing.roles.initiator?.action, expected);
    assert.equal(play.law.timing.roles.responder?.action, expected);
  }
});

test("a round opens both signs at one instant, and each face shows its own outcome", () => {
  const round = (one: "rock" | "paper" | "scissors", other: "rock" | "paper" | "scissors") => Social.rockPaperScissors({
    ...Social.ROUNDS.open, first: { ...first, side: "right", sign: one }, second: { ...second, side: "left", sign: other },
  });
  const { win, lose, tie } = Social.ROUNDS.open.faces;
  const faces = (plays: readonly IAutoMovieMotionHumanPlay[]) => plays.map((play) => (play.binding?.groups?.contact ?? []).flatMap((part) =>
    part.type === "expression" && part.props.face.type === "envelope" ? [part.props.face.target.name] : []));
  admit(round("rock", "scissors"));
  assert.deepEqual(faces(round("rock", "scissors")), [[win.name], [lose.name]]);
  assert.deepEqual(faces(round("rock", "paper")), [[lose.name], [win.name]]);
  assert.deepEqual(faces(round("paper", "paper")), [[tie.name], [tie.name]]);
  const [played] = round("rock", "scissors");
  const clock = played.law.timing;
  assert.ok(clock.type === "agreed");
  const instants = clock.roles.first?.props.phases.map(({ name }) => name);
  assert.ok(instants && instants.indexOf("reveal") > instants.indexOf("shake") && instants.indexOf("seen") > instants.indexOf("reveal"));
});
