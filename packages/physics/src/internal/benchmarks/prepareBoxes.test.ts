import assert from "node:assert/strict";
import { test } from "vitest";

import type { IBox } from "../xpbd/IBox";
import { prepareBoxes } from "./prepareBoxes";

const zero = { x: 0, y: 0, z: 0 };
const box: IBox = {
  center: { ...zero, y: 0.6 }, orientation: { ...zero, w: 1 }, mass: 1,
  halfExtents: { x: 0.5, y: 0.5, z: 0.5 }, friction: 0.7, restitution: 0,
};
const floor: IBox = { ...box, mass: null, center: { ...zero, y: -0.5 }, halfExtents: { x: 30, y: 0.5, z: 30 } };

test("reject unrepresentable clocks, mass blocks and prescribed velocities before stepping", () => {
  const input = { gravity: zero, timestep: 1, steps: 1, boxes: [box], velocities: [] };
  for (const timestep of [Infinity, Number.MIN_VALUE])
    assert.throws(() => prepareBoxes({ ...input, timestep }), RangeError);
  for (const bad of [
    { center: { ...zero, z: Infinity } }, { friction: Infinity }, { mass: Number.MIN_VALUE },
    { mass: Infinity }, { halfExtents: { ...box.halfExtents, y: 1e200 } },
  ]) assert.throws(() => prepareBoxes({ ...input, boxes: [{ ...box, ...bad }] }), RangeError);
  assert.throws(() => prepareBoxes({ ...input, gravity: { ...zero, x: Infinity } }), RangeError);
  assert.throws(() => prepareBoxes({ ...input, velocities: [
    { step: 0, box: 0, velocity: { ...zero, z: Infinity } },
  ] }), RangeError);
});

test("velocity addresses the original box array before the requested step", () => {
  const input = {
    gravity: zero, steps: 2, timestep: 0.25, boxes: [floor, box, { ...box, center: { ...box.center, x: 4 } }],
    velocities: [{ step: 1, box: 2, velocity: { ...zero, x: 2 } }],
  };
  const scene = prepareBoxes(input);
  input.velocities[0]!.velocity.x = 0;
  scene.step();
  const first = scene.read();
  assert.equal(first.length, 2);
  assert.equal(first[1]!.center.x, 4);
  first[1]!.center.x = 12;
  scene.step();
  assert.equal(scene.read()[1]!.center.x, 4.5);
  assert.equal(scene.read()[0]!.center.x, 0);
  assert.throws(scene.step, RangeError);
  assert.throws(() => prepareBoxes({ ...input, velocities: [{ step: 0, box: 0, velocity: zero }] }), RangeError);
});

// Newton f895949f newton/tests/test_rigid_contact.py:878-945. Y is up here.
test("a tilted upper box transfers momentum to the lower box and stays above the floor", () => {
  const upper: IBox = { ...box, center: { ...zero, y: 2.1 },
    orientation: { ...zero, x: Math.sin(0.25), w: Math.cos(0.25) } };
  const scene = prepareBoxes({
    gravity: { ...zero, y: -9.81 }, timestep: 1 / 60, steps: 60, boxes: [floor, box, upper], velocities: [],
  });
  let previous = scene.read();
  for (let i: number = 0; i < 60; ++i) {
    scene.step();
    const current = scene.read();
    for (const [index, body] of current.entries())
      assert.ok(Math.abs(body.center.y - previous[index]!.center.y) * 60 < Math.sqrt(2 * 9.81 * 1.6));
    previous = current;
  }
  for (const { center, orientation } of previous) {
    assert.ok(Math.abs(center.x) < 1 && Math.abs(center.z) < 1 && center.y > 0.25);
    assert.ok(Math.abs(Math.hypot(orientation.x, orientation.y, orientation.z, orientation.w) - 1) < 1e-12);
  }
  assert.ok(Math.abs(previous[1]!.orientation.x - upper.orientation.x) > 0);
});
