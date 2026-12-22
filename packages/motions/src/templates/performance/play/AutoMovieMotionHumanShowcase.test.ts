import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanShowcase as Showcase } from "./AutoMovieMotionHumanShowcase";

const LENS = { type: "root", entity: "camera" } as const;

const workOf = (play: IAutoMovieMotionHumanPlay) => play.binding?.groups?.work ?? [];

test("a model's weight is on the leg the chest turns to, and the hip bears the hand of that side", () => {
  const work = workOf(Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.editorial, lens: LENS }));
  const hips = work.find((part) => part.type === "trunkLean");
  const chest = work.find((part) => part.type === "trunkTurn");
  const hand = work.find((part) => part.type === "reachArm");
  assert.ok(hips?.type === "trunkLean" && chest?.type === "trunkTurn" && hand?.type === "reachArm");
  assert.deepEqual(hips.props.toward, { type: "heading", azimuth: 90 });
  assert.ok(chest.props.by.type === "target" && chest.props.by.target.type === "proportional");
  assert.ok(chest.props.by.target.of.type === "proportional");
  assert.equal(chest.props.by.target.of.yaw, 45);
  assert.equal(hand.props.side, "left");
  // Only the hand that hangs is let out.
  const out = work.flatMap((part) => part.type === "add" ? Object.keys(part.props.angles) : []).filter((bone) => bone.endsWith("UpperArm"));
  assert.deepEqual(out, ["rightUpperArm"]);
});

test("a pose without a way back is kept to the end", () => {
  const { retract: _, ...kept } = Showcase.MODEL_SHOWCASE_POSE.lapel;
  const look = workOf(Showcase.modelShowcasePose({ ...kept, lens: LENS })).find((part) => part.type === "lookAt");
  assert.ok(look?.type === "lookAt");
  assert.equal(look.props.end, "end");
});

test("a turnaround keeps one foot down at every second and brings both back to the start", () => {
  const play = Showcase.turnaroundShowcase({ lens: LENS, toward: "left", open: 0.5, quarter: 1, pause: 0.5, arms: { raise: 25, elbow: 15 }, lift: 0.04 });
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "support");
  const foot = (side: "left" | "right") =>
    (base.props.contacts ?? []).filter(({ effector }) => effector.type === "foot" && effector.side === side);
  assert.deepEqual(foot("left").map(({ start, end }) => [start, end]), [
    ["start", "turn1"], ["follow1", "turn2"], ["follow2", "turn3"], ["follow3", "turn4"], ["follow4", "end"],
  ]);
  assert.deepEqual(foot("right").map(({ start, end }) => [start, end]), [
    ["start", "follow1"], ["pause1", "follow2"], ["pause2", "follow3"], ["pause3", "follow4"], ["pause4", "end"],
  ]);
  const last = foot("left").at(-1)?.target;
  assert.ok(last !== undefined && "type" in last && last.type === "proportional" && last.of.type === "proportional");
  assert.equal(last.of.yaw, 360);
});

test("a phone in the hand is its own lens and faces back at the performer", () => {
  const work = workOf(Showcase.portraitSelfiePose({
    ...Showcase.PORTRAIT_SELFIE_POSE.playful, camera: { type: "phone", phone: "phone", side: "right" }, hand: { side: "left", accent: "wave" }, waves: { count: 2, degrees: 18 },
  }));
  const look = work.find((part) => part.type === "lookAt");
  assert.ok(look?.type === "lookAt");
  assert.deepEqual(look.props.target, { type: "site", entity: "phone", site: "screen" });
  const arm = work.find((part) => part.type === "reachArm" && part.props.side === "right");
  assert.ok(arm?.type === "reachArm");
  const stage = arm.props.stages[0];
  assert.ok(stage?.type === "goal" && stage.goal.target.type === "proportional");
  assert.ok((stage.goal.target.facing?.y.z ?? 0) < 0);
  const wave = work.find((part) => part.type === "add" && part.props.angles.leftHand !== undefined);
  assert.ok(wave?.type === "add");
  assert.deepEqual(wave.props.repeat, { count: 2, opposite: true });
});

test("a selfie leans to a camera that stands and holds a stick by its grip", () => {
  const pose = Showcase.PORTRAIT_SELFIE_POSE.bright;
  const stand = workOf(Showcase.portraitSelfiePose({ ...pose, camera: { type: "stand", lens: LENS } }));
  const lean = stand.find((part) => part.type === "trunkLean");
  assert.ok(lean?.type === "trunkLean");
  assert.deepEqual(lean.props.toward, { type: "target", target: LENS });
  assert.equal(stand.some((part) => part.type === "reachArm"), false);
  const stick = workOf(Showcase.portraitSelfiePose({ ...pose, camera: { type: "stick", stick: "stick", phone: "phone", side: "left" } }));
  const arm = stick.find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm");
  const stage = arm.props.stages[0];
  assert.ok(stage?.type === "goal");
  assert.deepEqual(stage.goal.effector, { type: "held", prop: "stick", site: "grip" });
});

test("the usual places of a phone and a stick are mirrored for the other hand", () => {
  for (const place of [Showcase.phoneAt, Showcase.stickAt]) {
    const [left, right] = [place("left"), place("right")];
    assert.ok(left.type === "proportional" && right.type === "proportional");
    assert.equal(left.x?.shares?.shoulderHalfWidth, -(right.x?.shares?.shoulderHalfWidth ?? 0));
    assert.deepEqual(left.z?.shares, right.z?.shares);
  }
});
