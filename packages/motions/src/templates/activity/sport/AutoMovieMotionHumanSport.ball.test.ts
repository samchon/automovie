import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanSport as Sport } from "./AutoMovieMotionHumanSport";

test("a left kick aims the instep one radius behind the ball and retains the launch line", () => {
  const action = Sport.kickBall({
    foot: "left", contactSpeed: 14, follow: 0.3, ball: "match", backswing: 0.35, followThrough: 0.15,
    recovery: 0.45, speed: 20, lift: 3,
  });
  const [hit, launch] = action.binding?.groups?.hit ?? [];
  assert.ok(hit?.type === "strike" && launch?.type === "custodyStrike");
  assert.equal(hit.props.speed, 14);
  assert.equal(hit.props.follow, 0.3);
  assert.equal(hit.props.braking, "rational");
  assert.equal(hit.props.throughTime, "strokeEnd");
  assert.equal(hit.props.time, "stroke");
  assert.equal(launch.props.time, "stroke");
  assert.deepEqual(hit.props.effector, { type: "foot", side: "left", point: "instep" });
  assert.deepEqual(launch.props.effector, hit.props.effector);
  const target = hit.props.target;
  assert.ok(target.type === "proportional");
  assert.deepEqual(target.z, { radii: { match: -1 } });
  assert.equal(target.of.type, "proportional");
  assert.equal(target.of.axes, "heading");
  assert.deepEqual(launch.props.aim, {
    type: "velocity", frame: target.of, velocity: { x: 0, y: 3, z: 20 },
  });
  assert.deepEqual(action.binding?.timing?.phases.map((p) => p.length), [0.35, 0.1, 0.15, 0.45]);
});

test("a contact-only header schedules the forehead without assigning outgoing velocity", () => {
  const at = { x: 1, y: 0, z: 8 };
  const action = Sport.header({
    ball: "ball", target: { kind: "point", frame: "world", at },
    impact: 0.4, recovery: 0.5,
  });
  assert.equal(action.binding?.groups?.hit?.length, 1);
  const hit = action.binding?.groups?.hit?.[0];
  assert.ok(hit?.type === "strike");
  assert.deepEqual(hit.props.effector, { type: "head", point: "forehead" });
  const target = hit.props.target;
  assert.ok(target.type === "proportional" && target.of.type === "proportional");
  assert.deepEqual(target.of.of, { type: "centre", entity: "ball" });
  assert.ok(target.of.toward?.type === "world");
  assert.deepEqual(target.of.toward.transform.position, at);
});

test("the racket face arrives at the authored second and carries the same hand into impact", () => {
  const action = Sport.forehand({
    contactSpeed: 21, follow: 0.45, ball: "tennis", tool: "racket", hand: "right", impact: 0.55, recovery: 0.4, speed: 8.9,
  });
  const [hit, launch] = action.binding?.groups?.hit ?? [];
  assert.ok(hit?.type === "strike" && launch?.type === "custodyStrike");
  assert.deepEqual(hit.props.effector, { type: "held", prop: "racket", site: "face" });
  assert.equal(hit.props.speed, 21);
  assert.equal(hit.props.follow, 0.45);
  assert.equal(hit.props.throughTime, "strokeEnd");
  assert.equal(launch.props.hand, "right");
  assert.deepEqual(action.binding?.timing?.names, { stroke: "contact", strokeEnd: "relax" });
  assert.deepEqual(action.binding?.timing?.phases.map((p) => p.length), [
    0.55 - 0.26, 0.26, 0.065, 0.4,
  ]);
});
