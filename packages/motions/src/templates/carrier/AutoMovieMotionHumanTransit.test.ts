import type { IAutoMovieMotionFrameTarget, IAutoMovieMotionHumanPlay } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanTransit as Transit } from "./AutoMovieMotionHumanTransit";

const names = (play: IAutoMovieMotionHumanPlay): readonly string[] => play.binding?.timing?.phases.map(({ name }) => name) ?? [];
const work = (play: IAutoMovieMotionHumanPlay) => play.binding?.groups?.work ?? [];
const feet = (play: IAutoMovieMotionHumanPlay) => {
  const base = play.binding?.operands?.support;
  assert.ok(base?.type === "footwork");
  return base.props;
};
const spot = (x: number, z: number): IAutoMovieMotionFrameTarget => ({
  type: "world", transform: { position: { x, y: 0, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
});

const WAY = {
  lift: 0.1, seconds: { step: 0.5, settle: 0.4 },
  steps: [{ side: "left", to: spot(0.1, 0.4) }, { side: "right", to: spot(-0.1, 0.8) }, { side: "left", to: spot(0.1, 0.8) }],
} as const;

test("a fare stops the feet after its step, and the hand is back with the next one", () => {
  const play = Transit.boardAndAlightTransit({
    ...WAY, vehicleType: "bus", fare: { by: { prop: "card", site: "face" }, hand: "right", reader: spot(-0.3, 0.9), after: 2, reach: 0.4, dwell: 0.2 },
  });
  assert.deepEqual(names(play), ["opening", "step1", "step2", "tapped", "step2Left", "step3"]);
  assert.deepEqual(feet(play).steps.map(({ leave, time }) => [leave, time]), [["start", "step1"], ["step1", "step2"], ["step2Left", "step3"]]);
  const arm = work(play).find((part) => part.type === "reachArm");
  assert.ok(arm?.type === "reachArm" && arm.props.back === "step3" && arm.props.start === "step2");
  const [stage] = arm.props.stages;
  assert.ok(stage?.type === "goal" && stage.start === "tapped" && stage.end === "step2Left");
  assert.deepEqual(stage.goal.effector, { type: "held", prop: "card", site: "face" });
});

test("a bar is held from the landing of one step to that of another, and a look ends with its step", () => {
  const play = Transit.boardAndAlightTransit({
    ...WAY, vehicleType: "rail", looks: [{ target: spot(0, 0.6), recruit: "head", from: 2, until: 2 }],
    rail: { prop: "carriage", site: "grabRail", hand: "left", from: 1, until: 3 },
  });
  const grip = work(play).find((part) => part.type === "gripOn");
  assert.ok(grip?.type === "gripOn");
  assert.deepEqual([grip.props.start, grip.props.time, grip.props.release, grip.props.back], ["start", "step1", "step3", "end"]);
  const look = work(play).find((part) => part.type === "lookAt");
  assert.ok(look?.type === "lookAt" && look.props.start === "step1" && look.props.end === "step2");
});

const BUTTON = { prop: "lift", button: "call", hand: "right", travel: 0.003, seconds: { reach: 0.6, press: 0.2, withdraw: 0.5 } } as const;

test("a lift is called, opens, is entered and shuts after the floor is chosen", () => {
  const play = Transit.boardAndAlightTransit({
    ...WAY, vehicleType: "elevator", call: BUTTON, floor: { ...BUTTON, button: "floorButton2" },
    doors: { prop: "lift", leaves: [{ articulation: "leftDoor", travel: 0.5 }, { articulation: "rightDoor", travel: 0.5 }], wait: 1, open: 1.5, shut: true },
  });
  assert.deepEqual(names(play), [
    "opening", "call1", "call1Up", "waiting", "doorsOpening", "entering", "step1", "step2", "step3", "choosing", "floor1", "floor1Up",
  ]);
  const doors = work(play).flatMap((part) => part.type === "drive" ? [part.props] : []);
  assert.deepEqual(doors.map(({ articulation }) => articulation), ["leftDoor", "rightDoor"]);
  for (const { keys } of doors)
    assert.deepEqual(keys.map(({ time, travel }) => [time, travel]), [["doorsOpening", 0], ["entering", 0.5], ["floor1Up", 0.5], ["end", 0]]);
  assert.equal(feet(play).steps[0]?.leave, "entering");
});

test("a lift that stands open is entered at once", () => {
  const play = Transit.boardAndAlightTransit({ ...WAY, vehicleType: "elevator" });
  assert.deepEqual(names(play), ["opening", "step1", "step2", "step3"]);
  assert.equal(feet(play).steps[0]?.leave, "start");
});

const RIDE = {
  vehicle: "bus", support: { site: "strapHandle1", hand: "right" }, way: 90, lift: 0.04,
  stance: [{ side: "left", to: spot(0.2, 0.2) }, { side: "right", to: spot(-0.2, 0) }], seconds: { step: 0.4, settle: 0.5 },
} as const;

test("a passenger leans by the way of the vehicle, whichever way they face", () => {
  const play = Transit.standRideWithStrapOrPole({ ...RIDE, moves: Transit.RIDES.brakingJolt });
  const leans = work(play).flatMap((part) => part.type === "trunkLean" ? [part.props] : []);
  assert.deepEqual(leans.map(({ toward, start, end }) => [toward !== undefined && "azimuth" in toward ? toward.azimuth : undefined, start, end]), [
    [270, "jolt", "joltOver"], [90, "halt", "haltOver"],
  ]);
  assert.equal(feet(play).on, "bus");
  assert.deepEqual(feet(play).sink?.slice(0, 4).map(({ time, depth }) => [time, typeof depth === "object" && "shares" in depth ? depth.shares?.thigh : undefined]), [
    ["jolt", 0], ["joltFull", 0.08], ["joltEased", 0.08], ["joltOver", 0],
  ]);
});

test("the hand holds on unless it is let go, and the other arm and the head stay free", () => {
  const grip = (letGo?: number) => {
    const play = Transit.standRideWithStrapOrPole({ ...RIDE, moves: [], seconds: { ...RIDE.seconds, ...(letGo === undefined ? {} : { letGo }) } });
    const part = work(play).find(({ type }) => type === "gripOn");
    assert.ok(part?.type === "gripOn");
    assert.deepEqual(play.law.policy.yields, ["head", "leftArm", "leftHand"]);
    return [part.props.time, part.props.release, part.props.take];
  };
  assert.deepEqual(grip(), ["stance2", undefined, false]);
  assert.deepEqual(grip(0.5), ["stance2", "letGo", false]);
});

test("a small step lands as its lean is full", () => {
  const [jolt] = Transit.RIDES.brakingJolt;
  const play = Transit.standRideWithStrapOrPole({ ...RIDE, moves: [{ ...jolt, step: { side: "left", to: spot(0.2, 0.3) } }] });
  assert.deepEqual(feet(play).steps.map(({ leave, time }) => [leave, time]), [["start", "stance1"], ["stance1", "stance2"], ["jolt", "joltFull"]]);
});

const POSE = { position: { x: -0.3, y: 0.1, z: -0.8 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;
const ROLL = {
  suitcase: "case", hand: "right", wheelStyle: "twoWheelTilt", rolling: POSE, route: { target: spot(0, 3) },
  resistance: { type: "force", newtons: 10 }, seconds: { reach: 0.8, tilt: 0.5, settle: 0.4 },
} as const;
const push = (play: IAutoMovieMotionHumanPlay) => {
  const part = work(play).find(({ type }) => type === "custodyPush");
  assert.ok(part?.type === "custodyPush");
  return part.props;
};

test("the bar is drawn before the case tips, and the case goes along in the frame of the walker", () => {
  const play = Transit.rollAndLiftSuitcase({ mode: "extendAndRoll", ...ROLL, travel: 0.4, draw: 0.6 });
  assert.deepEqual(names(play), ["opening", "pullHeld", "extended", "rolling", "stopped"]);
  const { path, frame, direction } = push(play);
  assert.deepEqual(path?.map(({ time }) => time), ["pullHeld", "extended", "rolling", "stopped", "end"]);
  assert.deepEqual(frame, { type: "root" });
  assert.equal(direction, "drag");
  const drive = work(play).find(({ type }) => type === "drive");
  assert.deepEqual(drive?.type === "drive" ? drive.props.keys.map(({ time, travel }) => [time, travel]) : undefined, [["pullHeld", 0], ["extended", 0.4]]);
});

test("a bump lifts the case within the walk, whose length stays the walk's own", () => {
  const play = Transit.rollAndLiftSuitcase({
    mode: "rollOnly", ...ROLL, wheelStyle: "fourWheelSpinner",
    bumps: [{ name: "sill", after: 1, lift: 0.03, seconds: 0.2 }, { name: "edge", after: 0.5, lift: 0.02, seconds: 0.1 }],
  });
  const { path, direction } = push(play);
  assert.equal(direction, "push");
  const raised = path?.find(({ time }) => time === "sillUp")?.pose;
  assert.ok(raised !== undefined && "position" in raised);
  assert.ok(Math.abs(raised.position.y - 0.13) < 1e-12);
  const last = play.binding?.timing?.phases.find(({ name }) => name === "edgeDown")?.length;
  assert.ok(typeof last === "object" && last.type === "split" && last.take === "rest" && typeof last.lead === "number");
  assert.ok(Math.abs(last.lead - 2.1) < 1e-12);
});

const HOIST = {
  mode: "hoistToTarget", suitcase: "case", grips: { left: "sideHandle", right: "topHandle" }, squat: 0.3, lean: 25, stepLift: 0.04,
  lifts: [{ name: "up", seconds: 1, pose: spot(0, 0.4) }, { name: "in", seconds: 0.8, pose: spot(0, 0.8), foot: { side: "right", to: spot(-0.1, 0.2) } }],
  seconds: { reach: 0.7, release: 0.6 },
} as const satisfies Transit.IHoist;

test("both hands carry the case through its lifts and the knees come up with it", () => {
  const play = Transit.rollAndLiftSuitcase(HOIST);
  assert.deepEqual(names(play), ["opening", "held", "up", "in"]);
  const share = work(play).find(({ type }) => type === "custodyShare");
  assert.ok(share?.type === "custodyShare");
  assert.deepEqual(share.props.holders.map(({ side, site, start, end }) => [side, site, start, end]), [
    ["left", "sideHandle", "held", "in"], ["right", "topHandle", "held", "in"],
  ]);
  assert.deepEqual(feet(play).sink?.map(({ time }) => time), ["start", "held", "up", "in"]);
  assert.deepEqual(feet(play).steps.map(({ side, leave, time }) => [side, leave, time]), [["right", "up", "in"]]);
});

test("a lid is shut after the hands have let go", () => {
  const play = Transit.rollAndLiftSuitcase({
    ...HOIST, lid: { prop: "car", articulation: "boot", handle: "bootHandle", hand: "right", reach: 0.8, travel: "rest", seconds: 0.7, settle: 0.2, withdraw: 0.5 },
  });
  assert.deepEqual(names(play), ["opening", "held", "up", "in", "lidHeld", "lidShut", "lidLeft"]);
});
