import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanGymnastics as Gymnastics } from "./AutoMovieMotionHumanGymnastics";

test("the handstand reverses each authored interval around its two-palm hold", () => {
  const folded = { pitch: 95, roll: 0, yaw: 0, lift: 0, joints: {} };
  const inverted = { pitch: 176, roll: 0, yaw: 0, lift: 0, joints: {} };
  const { binding } = Gymnastics.handstand({
    hold: 2, folded, inverted, foldSeconds: 0.7, invertSeconds: 1.1,
  });
  assert.deepEqual(binding?.timing?.phases.map((phase) => phase.length), [0.7, 1.1, 2, 1.1, 0.7]);
  const support = binding?.operands?.balance;
  assert.ok(support?.type === "support");
  assert.equal(support.props.keys?.[0]?.posture, folded);
  assert.equal(support.props.keys?.[1]?.posture, inverted);
  assert.equal(support.props.keys?.[2]?.posture, inverted);
  assert.equal(support.props.keys?.[3]?.posture, folded);
  assert.equal(support.props.keys?.[4]?.posture, "entered");
  const hands = support.props.contacts?.filter((contact) => contact.effector.type === "hand");
  assert.equal(hands?.length, 2);
  for (const hand of hands ?? []) {
    assert.equal(hand.start, "handsDown");
    assert.equal(hand.end, "release");
  }
});

test("a vault releases both soles together and flies on both sides of palm support", () => {
  const beat = { seconds: 0.2, posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} } };
  const { binding } = Gymnastics.tumble({
    kind: "handspringVault", blend: 0.12,
    hands: { left: { type: "site", site: "leftPalmMark" }, right: { type: "site", site: "rightPalmMark" } },
    feet: { left: { type: "site", site: "leftMatMark" }, right: { type: "site", site: "rightMatMark" } },
    kick: beat, handsDown: beat, inverted: beat, release: beat, feetDown: beat, relax: beat,
  });
  const course = binding?.operands?.course;
  assert.ok(course?.type === "support");
  assert.deepEqual(course.props.flights, [
    { start: "kick", end: "handsDown" }, { start: "release", end: "feetDown" },
  ]);
  assert.deepEqual(course.props.contacts?.slice(0, 2).map((contact) => contact.end), ["kick", "kick"]);
  assert.equal(binding?.interrupts?.walk?.[0]?.blend, 0.12);
});
