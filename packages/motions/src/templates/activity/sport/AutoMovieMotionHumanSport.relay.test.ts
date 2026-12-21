import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSport as Sport } from "./AutoMovieMotionHumanSport";

test("the relay schedules both reaches backward from the same film second", () => {
  const from = Sport.relayPass({
    hold: 0.2,
    role: "incoming", partner: "b", hand: "right", partnerHand: "left", time: 3.9,
  });
  const to = Sport.relayPass({
    hold: 0.2,
    role: "outgoing", partner: "a", hand: "left", palm: { x: 0.2, y: 0.1, z: -0.3 }, time: 3.9,
  });
  for (const play of [from, to]) {
    const phases = play.binding?.timing?.phases;
    assert.ok(phases);
    assert.deepEqual(phases[0]?.length, { type: "film", time: 3.9, before: phases[1]?.length });
    assert.deepEqual(phases[1]?.length, phases[3]?.length);
    assert.equal(phases[2]?.length, 0.2);
    assert.equal(play.binding?.groups?.pass?.length, 1);
  }
  const incoming = from.binding?.groups?.pass?.[0];
  const outgoing = to.binding?.groups?.pass?.[0];
  assert.ok(incoming?.type === "reachArm" && outgoing?.type === "reachArm");
  const fist = incoming.props.stages[0];
  const palm = outgoing.props.stages[0];
  assert.ok(fist?.type === "goal" && palm?.type === "goal");
  assert.deepEqual(fist.goal.target, { type: "site", entity: "b", site: "palmLeft" });
  assert.equal(fist.goal.align, "contact");
  assert.equal(fist.goal.delay, undefined);
  assert.equal(palm.goal.align, "frame");
  assert.equal(palm.goal.delay, undefined);
  assert.ok(palm.goal.target.type === "proportional");
  assert.deepEqual(palm.goal.target.facing, { y: { x: 0, y: 0, z: -1 }, z: { x: 0, y: -1, z: 0 } });

  const delayed = Sport.relayPass({
    hold: 0.2,
    role: "incoming", partner: "b", hand: "right", partnerHand: "left", time: 3.9, delay: 0.12,
  });
  const delayedReach = delayed.binding?.groups?.pass?.[0];
  assert.ok(delayedReach?.type === "reachArm" && delayedReach.props.stages[0]?.type === "goal");
  assert.equal(delayedReach.props.stages[0].goal.delay, 0.12);
});

test("the real baton changes custody at pass inside the stated zone", () => {
  const play = Sport.relayPass({
    role: "incoming", hand: "left", partnerHand: "right", partner: "anchor",
    time: 5, baton: "baton", end: "tip", hold: 0.2,
    zone: { from: { x: 0, y: 0, z: 1 }, to: { x: 0, y: 0, z: 31 } },
  });
  const [hand, zone, transfer] = play.binding?.groups?.pass ?? [];
  assert.ok(hand?.type === "reachArm" && zone?.type === "stayBetween");
  const goal = hand.props.stages[0];
  assert.ok(goal?.type === "goal");
  assert.deepEqual(goal.goal.effector, { type: "held", prop: "baton", site: "tip" });
  assert.equal(goal.end, "pass");
  assert.deepEqual(zone.props.target, { type: "root", entity: "baton" });
  assert.deepEqual(transfer, {
    type: "custodyTransfer",
    props: { prop: "baton", to: { type: "hand", subject: "anchor", side: "right" }, time: "pass" },
  });
});
