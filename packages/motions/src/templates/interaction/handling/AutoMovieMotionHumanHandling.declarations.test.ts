import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanMeeting } from "../../../primitives/human/authoring/group/AutoMovieMotionHumanMeeting";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanExchange } from "./AutoMovieMotionHumanExchange";
import { AutoMovieMotionHumanHandling } from "./AutoMovieMotionHumanHandling";

test("the carton rests at the mark before the fingers open and the next grip lifts it", () => {
  const compiler = motionSession();
  const to = { x: 0.32, y: 0.86, z: 0.37 };
  const put = AutoMovieMotionHumanHandling.putDown({
    type: "world", prop: "carton", hand: "left", to, releaseSeconds: 0.2, setback: 0.05, retreat: 0.08,
  });
  const take = AutoMovieMotionHumanHandling.pickUp({
    prop: "carton", handle: "right", hand: "left", lift: 0.1, gripClosed: 0.15,
  });
  for (const [subject, play] of [["giver", put], ["receiver", take]] as const) {
    const [action] = AutoMovieMotionHumanChain.subject(subject).play({
      ...play, id: play.name,
      location: here(),
    }).actions;
    assert.ok(action?.program.type === "program");
    const plan = compiler.motion.author.program(action.program);
    if (!plan.success) assert.fail(JSON.stringify(plan.errors));
  }
  const placement = put.binding?.groups?.work?.[0];
  assert.ok(placement?.type === "custodyPlace" && placement.props.target.type === "rest");
  assert.equal(placement.props.time, "placed");
  assert.equal(placement.props.holdEnd, undefined);
  assert.deepEqual([placement.props.setback, placement.props.retreat], [0.05, 0.08]);
  assert.ok(placement.props.target.on.type === "world");
  assert.deepEqual(placement.props.target.on.transform.position, to);
  assert.deepEqual(put.binding?.timing?.phases[1], { name: "placed", length: 0.2, fixed: true });
  const grip = take.binding?.groups?.work?.[0];
  assert.ok(grip?.type === "gripOn");
  assert.equal(grip.props.side, "left");
  assert.deepEqual(grip.props.target, { type: "site", entity: "carton", site: "right" });
  const lift = grip.props.stages?.[0];
  assert.ok(lift?.type === "goal" && lift.goal.target.type === "offset");
  assert.equal(lift.start, "lifted");
  assert.deepEqual(lift.goal.target.transform.position, { x: 0, y: 0.1, z: 0 });
  assert.equal(lift.goal.track, "frozen");
  assert.deepEqual(take.binding?.timing?.phases[1], {
    name: "gripClosed", length: 0.15, still: true,
  });
  // Every way that no seconds are given for is timed by its own length: the hand to the handle,
  // the lifted prop to where it is carried, the prop to its mark and the hand back from there.
  const handle = { type: "site", entity: "carton", site: "right" };
  const way = (play: IAutoMovieMotionHumanPlay, name: string) => {
    const length = play.binding?.timing?.phases.find((phase) => phase.name === name)?.length;
    assert.ok(typeof length === "object" && length.type === "aimed");
    return length.reach;
  };
  assert.deepEqual(way(take, "reach"), { type: "effector", limb: "leftArm", side: "left", target: handle });
  assert.equal(way(take, "liftOff"), 0.1);
  assert.deepEqual(way(take, "lifted"), {
    type: "frames",
    from: {
      type: "offset", of: handle, axes: "world",
      transform: { position: { x: 0, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    to: { type: "place", name: "carry", side: "left" },
  });
  const mark = { type: "world", transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
  const held = { type: "root", entity: "carton" };
  assert.deepEqual(way(put, "carry"), { type: "frames", from: held, to: mark });
  assert.deepEqual(way(put, "release"), { type: "frames", from: mark, to: held });
  const seated = AutoMovieMotionHumanHandling.putDownAperture({
    prop: "carton", hand: "left", onto: { prop: "rack", aperture: "mouth", point: "seat" }, releaseSeconds: 0.2, retreat: 0.05,
  });
  const rack = (site: string) => ({ type: "site", entity: "rack", site });
  assert.deepEqual(way(seated, "carry"), { type: "frames", from: held, to: rack("mouth") });
  assert.deepEqual(way(seated, "aperture"), { type: "frames", from: rack("mouth"), to: rack("seat") });
  assert.deepEqual(way(seated, "release"), { type: "frames", from: rack("seat"), to: held });

  const carry = { type: "world", transform: { position: { x: 0.2, y: 1.05, z: 0.35 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;
  const timedPut = AutoMovieMotionHumanHandling.putDown({
    type: "world", prop: "carton", hand: "left", to, carry: 0.45, releaseSeconds: 0.18, release: 0.35,
    setback: 0.05, retreat: 0.05,
  });
  assert.deepEqual(timedPut.binding?.timing?.phases.map(({ name, length }) => [name, length]), [
    ["carry", 0.45], ["placed", 0.18], ["release", 0.35],
  ]);
  const timedTake = AutoMovieMotionHumanHandling.pickUp({
    prop: "carton", handle: "right", hand: "left", lift: 0.1,
    reach: 0.4, gripClosed: 0.12, liftOff: 0.25, lifted: 0.3, carry,
  });
  assert.deepEqual(timedTake.binding?.timing?.phases.map(({ name, length }) => [name, length]), [
    ["reach", 0.4], ["gripClosed", 0.12], ["liftOff", 0.25], ["lifted", 0.3], ["upright", 0],
  ]);
  const timedGrip = timedTake.binding?.groups?.work?.[0];
  assert.ok(timedGrip?.type === "gripOn" && timedGrip.props.stages?.[1]?.type === "goal");
  assert.deepEqual(timedGrip.props.stages[1].goal.target, carry);
});

test("both bottle transfer roles share approach timing, contact width and authored dwell", () => {
  const meeting = AutoMovieMotionHumanMeeting.share({
    kind: "handover", prop: "waterBottle", width: 0.06, dwell: 0.4,
    roles: [
      { name: "giver", subject: "a", side: "left" },
      { name: "receiver", subject: "b", side: "right" },
    ],
  });
  const props: AutoMovieMotionHumanExchange.IHandover = {
    prop: "waterBottle", handle: "body", outcome: "transfer", meeting,
    giver: "a", receiver: "b", giverAction: "give", receiverAction: "take",
    giverHand: "left", receiverHand: "right",
  };
  const give = AutoMovieMotionHumanExchange.handOver(props);
  const take = AutoMovieMotionHumanExchange.receive(props);
  assert.ok(give.law.timing.type === "agreed" && take.law.timing.type === "agreed");
  assert.deepEqual(give.law.timing.roles, take.law.timing.roles);
  assert.equal(AutoMovieMotionHumanMeeting.dwell(meeting), 0.4);
  assert.equal(meeting.frames.giver?.role, "giver");
  assert.equal(meeting.frames.receiver?.role, "receiver");
  assert.deepEqual(take.binding?.partners, [{ performer: "a", action: "give", role: "giver" }]);
  const receive = take.binding?.groups?.custody?.[0];
  assert.ok(receive?.type === "custodyReceive");
  assert.equal(receive.props.site, "body");
  assert.equal(receive.props.stages?.length, 1);
  const decline = AutoMovieMotionHumanExchange.receive({ ...props, outcome: "decline" });
  assert.ok(decline.law.timing.type === "agreed");
  assert.equal(decline.law.timing.roles.receiver?.props.phases[0]?.length, 0);
  const wait = AutoMovieMotionHumanMeeting.wait({
    partner: { performer: "a", action: "give" }, event: "offered", delay: 0,
  });
  assert.deepEqual(wait, {
    type: "until", against: { performer: "a", action: "give" }, event: "offered", after: 0,
  });
});

test("a moving sheath retains its slider, socket and supporting hand through withdrawal", () => {
  const from = { prop: "sheath", aperture: "mouth", point: "seat", slider: "travel", slide: "rider" };
  const pull = { handle: "throat", turn: 15 };
  const draw = AutoMovieMotionHumanHandling.drawFromCarrier({ prop: "blade", hand: "left", from, pull });
  assert.deepEqual(draw.binding?.groups?.work, [{
    type: "withdraw", props: { prop: "blade", hand: "left", from, pull, start: "start", end: "end" },
  }]);
  assert.deepEqual(draw.binding?.timing?.names, { end: "drawn" });
});

test("the first sounding contact splits the score without a second fingering request", () => {
  const play = AutoMovieMotionHumanHandling.harp({
    prop: "harp", duration: 3,
    notes: [{ pitch: 60, time: 0, duration: 0.25 }, { pitch: 64, time: 1, duration: 0.25 }],
  });
  const operation = { type: "input", name: "score" };
  const phases = play.binding?.timing?.phases;
  assert.deepEqual(phases?.[0]?.length, { type: "operation", operation, end: "press1" });
  assert.deepEqual(phases?.[1]?.length, { type: "operation", operation, start: "press1" });
  assert.equal(play.binding?.operands?.score?.type, "voice");
  assert.deepEqual(play.binding?.groups?.accompaniment, []);
});
