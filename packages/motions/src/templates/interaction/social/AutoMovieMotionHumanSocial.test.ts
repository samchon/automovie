import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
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
      location: here(),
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

test("any number of pairs toast on one clock", () => {
  const pair = (index: number) => ({
    width: 0.07,
    participants: [
      { performer: `host${index}`, action: "toast", role: "initiator", side: "right" },
      { performer: `guest${index}`, action: "toast", role: "responder", side: "right" },
    ] as const,
  });
  const plays = Social.toastAll({ ...timing, pairs: [pair(1), pair(2), pair(3)] });
  admit(plays);
  assert.deepEqual(plays.map((play) => play.role), ["guest1", "guest2", "guest3", "guest4", "guest5", "guest6"]);
  for (const play of plays) assert.equal(play.binding?.partners?.length, 5);
});

test("a hug reaches both back sites while a clasp leaves one arm free", () => {
  const hugs = Social.hug(duet);
  const clasps = Social.shoulderClasp({ ...duet, side: "right" });
  const pumping = Social.thumbWrestle({
    ...duet, side: "left", width: 0.08, count: 3, amplitude: 0.02, pumpSeconds: 0.75,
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

test("joined fingers close on the other hand, hang at rest or keep authored angles with their pulse", () => {
  const joined = (fingers: Social.IHandHold["fingers"]) => Social.handHold({ ...duet, side: "left", width: 0.08, fingers });
  const held = (play: IAutoMovieMotionHumanPlay) => play.binding?.groups?.contact?.[1];
  const wrapped = joined(Social.HAND_HOLDS.palmToPalm);
  const pulsed = joined({
    type: "pulsed", digits: Social.LACED_DIGITS, accent: Social.HAND_ACCENTS.thumbStroke,
  });
  const laced = joined({ type: "interlaced", outermost: "second" });
  admit([...wrapped, ...joined(Social.HAND_HOLDS.looseFingers), ...pulsed, ...laced]);
  // Both hands state one joining with the same hand outermost.
  for (const play of laced) {
    const hand = held(play);
    assert.ok(hand?.type === "handClose");
    assert.deepEqual(hand.props.fingers,
      { type: "interlaced", first: { performer: second.performer, side: "right" } });
  }
  // Each hand closes on the partner's joined hand, which is the other one of two who stand side by side.
  for (const [play, side, entity, site] of [
    [wrapped[0], "left", second.performer, "palmRight"], [wrapped[1], "right", first.performer, "palmLeft"],
  ] as const)
    assert.deepEqual(held(play), {
      type: "handClose", props: { side, start: "joined", end: "relax", target: { type: "site", entity, site } },
    });
  const [loose] = joined(Social.HAND_HOLDS.looseFingers);
  const rest = held(loose);
  assert.ok(rest?.type === "handShape" && rest.props.shape === "relaxed" && rest.props.curl === undefined);
  const timed = pulsed[0].law.timing;
  assert.ok(timed.type === "agreed");
  assert.deepEqual(timed.roles.first?.props.phases.map(({ name }) => name),
    ["approach", "joined", "press1", "eased1", "press2", "eased2", "relax"]);
});

test("a head comes to a shoulder by its contact, and a stated lean is added to it", () => {
  const spec = {
    ...timing, ...Social.HEAD_ON_SHOULDER, rester: first, supporter: second,
    shoulder: "left", armAround: false, supporterHeadRest: false,
  } as const;
  const types = (play: IAutoMovieMotionHumanPlay) => play.binding?.groups?.contact?.map(({ type }) => type);
  const plain = Social.headOnShoulder(spec);
  const leaning = Social.headOnShoulder({ ...spec, lean: { trunkDegrees: 11, headDegrees: 20 } });
  admit([...plain, ...leaning]);
  assert.deepEqual(types(plain[0]), ["trunkHead"]);
  assert.equal(types(leaning[0])?.length, 3);
  const head = plain[0].binding?.groups?.contact?.[0];
  assert.ok(head?.type === "trunkHead" && head.props.goal.effector.type === "head");
  assert.equal(head.props.goal.effector.point, "cheekRight");
  assert.deepEqual(head.props.goal.target, { type: "site", entity: second.performer, site: "shoulderLeft" });
});

test("a blink shuts within the lead of the eyes and is over when the trunk starts", () => {
  const play = Social.turnToSpeaker({
    hold: 1, withdraw: 0.6, leadSeconds: 0.25, shutSeconds: 0.1, turnSeconds: 0.7, body: "spine",
    attitude: Social.ATTITUDES.warm, speaker: { type: "site", entity: "b", site: "face" },
  });
  admit([play]);
  const blink = play.binding?.groups?.contact?.flatMap((part) =>
    part.type === "expression" && part.props.face.type === "envelope"
      && part.props.face.target.channels.eyeBlinkLeft === 1 ? [part.props.face] : []);
  assert.equal(blink?.length, 1);
  assert.deepEqual([blink[0]!.onset, blink[0]!.hold, blink[0]!.end], ["glance", "shut", "turn"]);
});

test("the fist on the palm stands over it by the player's own hand", () => {
  const { lowered } = Social.ROUNDS.onPalm;
  assert.deepEqual(lowered.from.frame.y.shares, { forearm: Social.ROUNDS.onPalm.anvil.up, handBreadth: 0.5 });
});
