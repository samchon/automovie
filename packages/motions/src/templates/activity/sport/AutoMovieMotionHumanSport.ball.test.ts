import { AutoMovieArchetypeBall } from "@automovie/archetypes";
import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../internal/test/motions/humanPerformance";
import { AutoMovieMotionHumanSport as Sport } from "./AutoMovieMotionHumanSport";

const location = here();

/** What a stated time leaves after its first part. */
const rest = <Of>(of: Of, lead: number) => ({ type: "split", exact: true, take: "rest", of, lead }) as const;

test("a left kick aims the instep one radius behind the ball and retains the launch line", () => {
  const action = Sport.kickBall({
    foot: "left", contactSpeed: 14, follow: 0.3, ball: "match", backswing: 0.35, followThrough: 0.15,
    recovery: 0.45, speed: 20, lift: 3,
  });
  const [hit, launch] = action.binding?.groups?.hit ?? [];
  assert.ok(hit?.type === "strike" && launch?.type === "custodyStrike");
  assert.equal(hit.props.speed, 14);
  assert.equal(hit.props.follow, 0.3);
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
  // The leg is drawn behind its own hip and over the floor before it swings.
  const back = hit.props.windup?.target;
  assert.ok(back?.type === "proportional" && back.of.type === "proportional");
  assert.deepEqual(back.of.z?.from, { type: "link", link: "leftUpperLeg" });
  assert.ok((back.z?.shares?.thigh ?? 0) < 0 && (back.z?.shares?.shank ?? 0) < 0);
  assert.ok((back.y?.shares?.thigh ?? -1) > -1 && (back.y?.shares?.shank ?? -1) > 0);
});

test("a kick with a swing of its own winds up where the author says and takes his seconds", () => {
  const action = Sport.kickBall({
    foot: "right", contactSpeed: 5, follow: 0.1, ball: "match", backswing: 0.2, followThrough: 0.2, recovery: 0.4,
    swing: { ...Sport.INSTEP_KICK, seconds: 0.3, back: { ahead: { shank: -0.8 }, up: { thigh: -1, shank: -0.6 } } },
  });
  const hit = action.binding?.groups?.hit?.[0];
  assert.ok(hit?.type === "strike" && hit.props.windup?.target?.type === "proportional");
  assert.deepEqual(hit.props.windup.target.z, { shares: { shank: -0.8 } });
  assert.deepEqual(hit.props.windup.target.y, { shares: { thigh: -1, shank: -0.6 } });
  assert.equal(action.binding?.timing?.phases[1]?.length, 0.3);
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
    rest(0.55, 0.26), { ...rest(0.55, 0.26), take: "lead" }, 0.065, 0.4,
  ]);
});

test("an instep kick keeps leg angles in range, clears the floor and launches the ball", () => {
  const ballModel = AutoMovieArchetypeBall.create({ kind: "football", grip: "two-hand", location }, 1);
  const { motion, model } = motionSession();
  const radius = model.product(ballModel, { type: "solids" });
  assert.ok(radius.success);
  const sphere = Object.values(radius.value).flat().find((s) => s.kind === "sphere");
  assert.ok(sphere && sphere.kind === "sphere");
  const r = sphere.radius;
  const ball: IAutoMovieMotionPerformance.IProp = {
    id: "football", location, subject: ballModel, points: {},
    frame: { position: { x: -0.09, y: 0, z: 0.3 + r }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const centre = { x: -0.09, y: r, z: 0.3 + r };
  const play = Sport.kickBall({
    foot: "right", contactSpeed: 14, follow: 0.3, ball: "football",
    backswing: 0.35, followThrough: 0.15, recovery: 0.45, speed: 20,
  });
  const soles = ["heelRight", "ballRight", "toeRight", "soleRight"] as const;
  const prepared = motion.author.prepare({
    type: "performance", id: "instep-kick", location, props: [ball],
    performers: [humanPerformer(location, "a", [play])],
  }, {
    frames: [
      { type: "site", performer: "a", path: ["instepRight"] },
      ...soles.map((site) => ({ type: "site" as const, performer: "a", path: [site] as [string] })),
    ],
  });
  assert.ok(prepared.success, prepared.success ? undefined : JSON.stringify(prepared.errors));
  const reader = prepared.value;
  for (let k = 0; k <= 48; ++k) {
    const t = reader.interval.start + (reader.interval.end - reader.interval.start) * k / 48;
    const sample = reader.read({ filmSecond: t });
    assert.ok(sample.success, sample.success ? undefined : JSON.stringify(sample.errors));
    const subject = sample.value.performers[0]!;
    for (const frame of subject.frames)
      if ((soles as readonly string[]).includes(frame.path[0]!))
        assert.ok(frame.world.translation.y >= -1e-6, `${frame.path[0]} dropped below floor at ${t}: ${frame.world.translation.y}`);
  }
  const stroke = reader.actions[0]!.instants.find((i) => i.name === "stroke")!.filmSecond;
  const atStroke = reader.read({ filmSecond: stroke });
  assert.ok(atStroke.success);
  const instep = atStroke.value.performers[0]!.frames.find((f) => f.path[0] === "instepRight")!.world.translation;
  assert.ok(Math.abs(V.distance(instep, centre) - r) <= 1e-6);
  const after = reader.read({ filmSecond: stroke + 0.1 });
  assert.ok(after.success);
  const flight = after.value.flights.find((f) => f.prop === "football");
  assert.ok(flight && flight.state.velocity.z >= 19.99);
});
