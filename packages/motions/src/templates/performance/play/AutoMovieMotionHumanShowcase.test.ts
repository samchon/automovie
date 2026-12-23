import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieMotionHumanPlay } from "@automovie/interface";

import { AutoMovieMotionHumanShowcase as Showcase } from "./AutoMovieMotionHumanShowcase";

const LENS = { type: "root", entity: "camera" } as const;

const workOf = (play: IAutoMovieMotionHumanPlay) => play.binding?.groups?.work ?? [];

test("a model's weight is on the leg the chest turns to, and the hip bears the hand of that side", () => {
  const work = workOf(Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.editorial, lens: LENS }));
  const play = Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.editorial, lens: LENS });
  const feet = play.binding?.operands?.support;
  assert.ok(feet?.type === "footwork");
  assert.deepEqual(feet.props.steps.map(({ side, leave, time }) => [side, leave, time]), [["left", "loaded", "stroke"], ["left", "released", "end"]]);
  const set = feet.props.steps[0]?.target;
  assert.ok(set !== undefined && "type" in set && set.type === "proportional");
  assert.equal(set.z?.shares?.shoulderHalfWidth, -0.9);
  assert.deepEqual(feet.props.weight?.find(({ time }) => time === "stroke"), { time: "stroke", side: "left", share: 0.7 });
  const chest = work.find((part) => part.type === "trunkTurn");
  const hand = work.find((part) => part.type === "reachArm");
  assert.ok(chest?.type === "trunkTurn" && hand?.type === "reachArm");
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

test("a model whose feet are not set keeps both where they stand", () => {
  const feet = Showcase.modelShowcasePose({ ...Showcase.MODEL_SHOWCASE_POSE.lapel, lens: LENS }).binding?.operands?.support;
  assert.ok(feet?.type === "footwork");
  assert.deepEqual(feet.props.steps, []);
  assert.deepEqual(feet.props.weight?.find(({ time }) => time === "stroke"), { time: "stroke", side: "right", share: 0.5 });
});

test("a turnaround keeps one foot down at every second and brings both back to the start", () => {
  const play = Showcase.turnaroundShowcase({ ...Showcase.TURNAROUND_SHOWCASE.allSides, lens: LENS });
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

test("a turn goes as far as the author says, and on without a pause where none is given", () => {
  const play = Showcase.turnaroundShowcase({
    lens: LENS, toward: "right", open: 0.5, arms: { raise: 20 }, lift: 0.04,
    stops: [{ degrees: 70, step: 0.4 }, { degrees: 160, step: 0.5, pause: { seconds: 1, lens: true } }],
  });
  const timing = play.binding?.timing;
  assert.ok(timing !== undefined && "phases" in timing);
  assert.deepEqual(timing.phases.map(({ name, length }) => [name, length]), [
    ["opening", 0.5], ["turn1", 0.4], ["follow1", 0.4], ["turn2", 0.5], ["follow2", 0.5], ["pause2", 1], ["close", 0.5],
  ]);
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "support");
  const feet = (base.props.contacts ?? []).map(({ effector, start, end, target }) => [
    effector.type === "foot" ? effector.side : undefined, start, end,
    target !== undefined && "type" in target && target.type === "proportional" && target.of.type === "proportional" ? target.of.yaw : 0,
  ]);
  assert.deepEqual(feet, [
    ["left", "start", "follow1", 0], ["left", "turn2", "follow2", -70], ["left", "pause2", "end", -160],
    ["right", "start", "turn1", 0], ["right", "follow1", "turn2", -70], ["right", "follow2", "end", -160],
  ]);
  const looks = workOf(play).flatMap((part) => part.type === "lookAt" ? [[part.props.start, part.props.end]] : []);
  assert.deepEqual(looks, [["start", "turn1"], ["follow2", "end"]]);
  assert.equal(workOf(play).some((part) => part.type === "expression"), false);
});

test("a phone in the hand is its own lens and faces the performer", () => {
  const work = workOf(Showcase.portraitSelfiePose({
    ...Showcase.PORTRAIT_SELFIE_POSE.playful, camera: { type: "phone", phone: "phone", side: "right", place: Showcase.phoneAt("right", Showcase.ARM_LINE.high) }, hand: { side: "left", accent: "wave" }, waves: { count: 2, degrees: 18 },
  }));
  const look = work.find((part) => part.type === "lookAt");
  assert.ok(look?.type === "lookAt");
  assert.deepEqual(look.props.target, { type: "site", entity: "phone", site: "screen" });
  const arm = work.find((part) => part.type === "reachArm" && part.props.side === "right");
  assert.ok(arm?.type === "reachArm");
  const stage = arm.props.stages[0];
  assert.ok(stage?.type === "goal" && stage.goal.target.type === "aimed");
  assert.deepEqual(stage.goal.target.toward, { type: "site", site: "noseBridge" });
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
  const stick = workOf(Showcase.portraitSelfiePose({ ...pose, camera: { type: "stick", stick: "stick", phone: "phone", side: "left", place: Showcase.stickAt("left", Showcase.ARM_LINE.stick) } }));
  const arm = stick.find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm");
  const stage = arm.props.stages[0];
  assert.ok(stage?.type === "goal");
  assert.deepEqual(stage.goal.effector, { type: "held", prop: "stick", site: "grip" });
});

test("a selfie without a lean stands upright, and the author's own hand is taken as it is", () => {
  const { lean: _, ...upright } = Showcase.PORTRAIT_SELFIE_POSE.bright;
  const own = { side: "right", fingers: "count5", at: { up: 0.2, fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 } } } as const;
  const work = workOf(Showcase.portraitSelfiePose({ ...upright, camera: { type: "stand", lens: LENS }, hand: own, waves: { count: 1, degrees: 10 } }));
  assert.equal(work.some((part) => part.type === "trunkLean"), false);
  assert.ok(work.some((part) => part.type === "reachArm" && part.props.side === "right"));
  assert.ok(work.some((part) => part.type === "add" && part.props.angles.rightHand !== undefined));
});

test("the line of an arm is mirrored for the other hand and keeps its share", () => {
  const line = { way: { x: 0.2, y: 0.4, z: 1 }, share: 0.8 };
  const [left, right] = [Showcase.stickAt("left", line), Showcase.stickAt("right", line)];
  assert.ok(left.type === "extended" && right.type === "extended");
  assert.deepEqual([left.share, right.share], [0.8, 0.8]);
  assert.ok(left.of.type === "proportional" && right.of.type === "proportional");
  assert.deepEqual(left.of.facing?.z, { x: 0.2, y: 0.4, z: 1 });
  assert.deepEqual(right.of.facing?.z, { x: -0.2, y: 0.4, z: 1 });
});
