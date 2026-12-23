import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanJumping as Jumping } from "../walking/AutoMovieMotionHumanJumping";
import { AutoMovieMotionHumanAerial as Aerial } from "./AutoMovieMotionHumanAerial";

test("a two-foot salto shares the launch course and leaves absorption to land", () => {
  const play = Aerial.salto({
    apex: 0.55, push: 0.42, shape: "straight", somersaults: -1, twists: 1,
    depth: 83, arms: false,
  });
  const push = play.binding?.operands?.push;
  const leap = play.binding?.groups?.leap;
  assert.equal(leap?.length, 1);
  const flight = leap?.[0];
  assert.ok(push?.type === "flightTakeoff" && flight?.type === "flight");
  assert.equal(push.props.feet, "both");
  assert.equal(push.props.arms, false);
  assert.equal(push.props.launch, flight.props.launch);
  assert.deepEqual(flight.props.turns, { somersaults: -1, twists: 1 });
  assert.equal(flight.props.shape, undefined);
  assert.deepEqual(play.binding?.timing?.names, { end: "touchdown" });
  const landing = Aerial.land({ feet: "left", recover: 0.6 }).binding;
  assert.equal(landing?.timing?.phases[0]?.length, 0.6);
  const part = landing?.operands?.landing;
  assert.ok(part?.type === "flightLand");
  assert.equal(part.props.feet, "left");
});

test("a two-foot jump is the leap from one foot without its landing", () => {
  const to = { x: 0, y: 0, z: 0.6 };
  const land = { type: "world", transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;
  const both = Aerial.jump({ apex: 0.3, push: 0.4, to: land }).binding;
  const one = Jumping.jump({ foot: "right", apex: 0.3, push: 0.4, recover: 0.5, to }).binding;
  assert.deepEqual(both?.timing?.names, { end: "touchdown" });
  assert.deepEqual(both?.timing?.phases.map(({ name }) => name), ["push", "takeoff"]);
  assert.deepEqual(one?.timing?.phases.map(({ name }) => name), ["push", "takeoff", "touchdown"]);
  const [flight] = both?.groups?.leap ?? [], [leapt] = one?.groups?.leap ?? [];
  assert.ok(flight?.type === "flight" && leapt?.type === "flight");
  assert.deepEqual({ ...flight.props, end: "touchdown" }, leapt.props);
});

test("the canopy clock reads both sides of one inflation interval", () => {
  const { binding } = Aerial.canopyDescent({ canopy: { height: 100, drag: 25, inflation: 2 } });
  const operation = { type: "input", name: "fall" };
  assert.deepEqual(binding?.timing?.phases.map((phase) => phase.length), [
    { type: "operation", operation, end: "deploy" },
    2,
    { type: "operation", operation, start: "full" },
  ]);
});

test("a rightward salto from the left foot lands with both feet on the named deck", () => {
  const position = { x: -0.9, y: 0.2, z: 0 };
  const { binding } = Jumping.jump({
    foot: "left", to: position, on: "deck", apex: 0.7, push: 0.35, recover: 0.5,
    rotation: { shape: "straight", way: "right", somersault: 1 },
  });
  const push = binding?.operands?.push;
  const [flight, landing] = binding?.groups?.leap ?? [];
  assert.ok(push?.type === "flightTakeoff" && flight?.type === "flight" && landing?.type === "flightLand");
  assert.equal(push.props.feet, "left");
  assert.equal(push.props.launch, flight.props.launch);
  assert.deepEqual(flight.props.turns, { axis: "sagittal", somersaults: -1 });
  assert.ok(flight.props.land?.type === "world");
  assert.deepEqual(flight.props.land.transform.position, position);
  assert.equal(landing.props.feet, "both");
  assert.equal(landing.props.time, flight.props.end);
  assert.deepEqual(landing.props.on, { kind: "prop", subject: "deck" });
  assert.deepEqual(binding?.timing?.names, { end: "settled" });
});
