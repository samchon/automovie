import type { IAutoMovieMotionFrameTarget, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSport as Sport } from "./AutoMovieMotionHumanSport";

const root: IAutoMovieMotionFrameTarget = { type: "root" };
const feet = { left: { type: "site", site: "soleLeft" }, right: { type: "site", site: "soleRight" } } as const;
const pose: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0.1, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** What a stated time leaves after its first part. */
const rest = <Of>(of: Of, lead: number) => ({ type: "split", exact: true, take: "rest", of, lead }) as const;

test("a held club travels out and back twice before the final address hold", () => {
  const waggle = { ...pose, position: { ...pose.position, x: 0.1 } };
  const play = Sport.racket({
    kind: "golfAddress", implement: "putter", hand: "right", first: "left", lift: 0.04,
    hold: 0.5,
    address: {
      feet, step: [0.2, 0.3], recovery: 0.25,
      tool: {
        frame: root, pose, support: "supportGrip", freedom: { type: "fixed" },
        waggle: { pose: waggle, seconds: 0.15 },
      },
    },
  });
  const move = play.binding?.groups?.address?.[0];
  assert.ok(move?.type === "custodyMove");
  assert.equal(move.props.support?.side, "left");
  assert.deepEqual(move.props.path.map((k) => k.pose), [pose, waggle, pose, waggle, pose, pose]);
  assert.deepEqual(play.binding?.timing?.phases.map((p) => p.length),
    [0.2, 0.3, 0.15, 0.15, 0.15, 0.15, 0.5, 0.25]);
});

test("a level putt separates the face speed, through time and ball velocity", () => {
  const velocity = { x: 1.4, y: 0, z: 0 };
  const play = Sport.implementHit({
    kind: "golfPutt", hand: "right", tool: "putter", ball: "ball", target: root,
    support: { site: "supportGrip", freedom: { type: "fixed" } },
    ready: 0.3, swing: 0.32, recovery: 0.5, follow: 0.14, followSeconds: 0.125,
    speed: 1.6, velocity,
  });
  const [face, grip, ball] = play.binding?.groups?.swing ?? [];
  assert.ok(face?.type === "strike" && grip?.type === "gripOn" && ball?.type === "custodyStrike");
  assert.deepEqual(face.props.effector, { type: "held", prop: "putter", site: "face" });
  assert.equal(face.props.throughTime, "through");
  assert.equal(face.props.speed, 1.6);
  assert.equal(grip.props.side, "left");
  assert.equal(ball.props.time, face.props.time);
  assert.deepEqual(ball.props.aim, { type: "velocity", velocity });
  assert.deepEqual(play.binding?.timing?.phases.map((p) => p.length), [0.3, 0.32, 0.125, rest(0.5, 0.125)]);
});

test("a full golf drive keeps trunk turns spinal alongside the hip bow", () => {
  const play = Sport.implementHit({
    kind: "golfDrive", hand: "right", tool: "driver", ball: "ball", target: root,
    support: { site: "supportGrip", freedom: { type: "fixed" } },
    ready: 0.4, swing: 0.3, recovery: 0.55, follow: 0.25, followSeconds: 0.1,
    speed: 12, velocity: { x: 0, y: 2, z: 20 },
    lean: 30, windup: { target: root },
    turn: { backswing: -48, finish: 52, finishAfter: 0.28 },
  });
  const swing = play.binding?.groups?.swing ?? [];
  const bow = swing.find((part) => part.type === "trunkLean");
  const turns = swing.filter((part) => part.type === "trunkTurn");
  assert.ok(bow && bow.props.share === "hips" && bow.props.angle === 30);
  assert.equal(turns.length, 2);
  for (const turn of turns) assert.equal(turn.props.share, undefined);
});

test("the split releases both soles together and lands at their individual targets", () => {
  const beat = { seconds: 0.25, posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} } };
  const play = Sport.racket({
    kind: "splitStep", hand: "right",
    split: { feet, dip: beat, takeoff: beat, flight: beat, absorb: beat, settle: beat },
  });
  const hop = play.binding?.operands?.hop;
  assert.ok(hop?.type === "support" && hop.props.contacts);
  assert.deepEqual(hop.props.flights, [{ start: "takeoff", end: "landing" }]);
  assert.deepEqual(hop.props.contacts.filter((c) => c.start === "landing").map((c) => c.target),
    [feet.left, feet.right]);
});

test("the catcher presents the glove opposite the throwing hand and keeps a requested crouched exit", () => {
  const play = Sport.baseball({
    kind: "catcherCrouch", throwing: "left", set: 0.6, hold: 0.5, relax: 0,
    glove: { x: -0.1, y: -0.3, z: 0.55 },
  });
  const [crouch, glove] = play.binding?.groups?.field ?? [];
  assert.ok(crouch?.type === "trunkCrouch" && glove?.type === "reachArm");
  assert.deepEqual(crouch.props.depth, { type: "knee", degrees: 150, heels: "up" });
  assert.equal(crouch.props.fall, 0);
  assert.equal(glove.props.side, "right");
  assert.equal(glove.props.back, undefined);
});

test("a fielder squats as low as the author says", () => {
  const play = Sport.baseball({
    kind: "groundBall", throwing: "right", set: 0.6, hold: 0.5, diameter: 0.074, crouch: { knee: 80, pitch: 50 },
  });
  const crouch = play.binding?.groups?.field?.[0];
  assert.ok(crouch?.type === "trunkCrouch");
  assert.deepEqual(crouch.props.depth, { type: "knee", degrees: 80, heels: "flat" });
  assert.equal(crouch.props.pitch, 50);
});

test("a throw-in without a flight time uses the recorded release angle and two planted feet", () => {
  const beat = { seconds: 0.25, posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} } };
  const play = Sport.ballSport({
    kind: "throwIn", prop: "ball", at: { x: 0, y: 1, z: 4 }, recovery: 0.2, arms: [],
    beats: { ready: beat, strokeStart: beat, stroke: beat, strokeEnd: beat, relax: beat },
  });
  const stance = play.binding?.operands?.stance;
  assert.ok(stance?.type === "support");
  assert.equal(stance.props.contacts?.length, 2);
  const launch = play.binding?.groups?.arms?.[0];
  assert.ok(launch?.type === "custodyLaunch" && launch.props.aim.type === "angle");
  assert.equal(launch.props.aim.elevation, 30);
  assert.deepEqual(launch.props.sides, ["left", "right"]);
});

test("a throw-in leaves at the elevation the author states", () => {
  const play = Sport.ballSport({ kind: "throwIn", prop: "ball", at: { x: 0, y: 1, z: 4 }, elevation: 50 });
  const launch = play.binding?.groups?.arms?.find(({ type }) => type === "custodyLaunch");
  assert.ok(launch?.type === "custodyLaunch" && launch.props.aim.type === "angle");
  assert.equal(launch.props.aim.elevation, 50);
});

test("a mimed racket stroke keeps fist handShape directly on multi-stage reachArm", () => {
  const play = Sport.racket({
    kind: "squashDrive",
    hand: "right",
    stance: {
      contacts: [{ effector: { type: "foot", side: "left" } }, { effector: { type: "foot", side: "right" } }],
      ends: "standing",
    },
    phases: [
      { name: "approach", length: 0.36, fixed: true, event: false },
      { name: "ready", length: 0.05, fixed: true },
      { name: "strokeStart", length: 0.19, fixed: true },
      { name: "stroke", length: 0.2, fixed: true },
      { name: "strokeEnd", length: 0.05, fixed: true },
      { name: "relax", length: 0.12, fixed: true },
    ],
    marks: { ready: root, strokeStart: root, stroke: root, strokeEnd: root },
  });
  const swing = play.binding?.operands?.swing;
  assert.ok(swing?.type === "reachArm");
  assert.equal(swing.props.shape, "fist");
  assert.equal(swing.props.stages.length, 4);
  assert.equal(play.binding?.groups?.grip, undefined);
});
