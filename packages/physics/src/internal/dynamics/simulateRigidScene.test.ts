import type { IAutoMoviePhysicalSimulationInput as Input } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PhysicalFixtures } from "../test/engine/PhysicalFixtures";
import { simulateRigidScene } from "./simulateRigidScene";

function drop(compliance: number): Input.IInput {
  const profile = PhysicalFixtures.sphere(0.1, compliance);
  const input = PhysicalFixtures.input([PhysicalFixtures.body("ball", profile, 1)], 1);
  input.gravity.y = -9.81;
  input.floor = 0;
  return input;
}

test("the first rigid impulse arrests a one-kilogram drop and the next supports its weight", () => {
  const result = simulateRigidScene(drop(0));
  assert.ok(result.success);
  const [first, next] = result.value.contacts[0]!.samples!;
  assert.ok(first!.start > 0.3);
  assert.ok(first!.impulse / (first!.end - first!.start) > 300);
  assert.ok(next!.impulse > 0 && next!.impulse < first!.impulse);
  assert.equal(result.value.frames.length, 121);
  assert.equal(result.value.frames[120]!.bodies.ball!.root!.position.y, 0.1);
});

test("a compliant shell records transferred impulse separately from the rigid core", () => {
  const input = drop(0.1);
  input.bodies[0]!.mode = { kind: "exaggerated", compliance: 1, gravity: 1,
    impulse: Number.MIN_VALUE, reason: "Subnormal transfer at the soft layer." };
  const result = simulateRigidScene(input);
  assert.ok(result.success);
  const samples = result.value.contacts.flatMap((c) => c.samples ?? []);
  assert.ok(samples.some((s) => s.impulse > 0 && s.appliedImpulse?.b === 0));
  assert.ok(samples.some((s) => s.appliedImpulse && s.appliedImpulse.b > 0));
  assert.ok(samples.every((s) => s.appliedImpulse?.a === 0));
  assert.equal(result.value.ownership[0]!.kind, "dynamic");
});

test("step budgets are applied before allocation", () => {
  const input = drop(0);
  input.maximumSteps = 119;
  const result = simulateRigidScene(input);
  assert.ok(!result.success);
  assert.equal(result.errors[0]!.kind, "budget");
  assert.equal(result.value, null);
});
