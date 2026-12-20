import type { IAutoMoviePhysicalProfile as Profile } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PhysicalFixtures as F } from "../test/engine/PhysicalFixtures";
import { simulateRigidScene } from "./simulateRigidScene";

function cube(): Profile {
  const profile: Profile = F.sphere();
  const root = profile.segments[0]!;
  root.inertia = { x: 1 / 6, y: 1 / 6, z: 1 / 6 };
  root.shapes = [{ ...root.shapes[0]!, kind: "box", halfExtents: { x: 0.5, y: 0.5, z: 0.5 } }];
  return profile;
}

test("a one-newton-second blow away from the mass centre changes both momenta before the first step", () => {
  const input = F.input([F.body("cube", cube(), 1 / 120)], 1 / 120);
  input.impulses.push({ body: "cube", bone: "root", step: 1, point: { x: 0.5, y: 1, z: 0 },
    impulse: { x: 0, y: 1, z: 0 } });
  const result = simulateRigidScene(input);
  assert.ok(result.success);
  assert.equal(result.value.impulses[0]!.time, 0);
  const end = result.value.frames[1]!.bodies.cube!.root!;
  assert.ok(Math.abs(end.angularVelocity.z - 3) < 1e-12);
  assert.ok(Math.abs(end.position.y - (1 + 1 / 120)) < 1e-12);
  assert.equal(result.value.frames[0]!.bodies.cube!.root!.velocity.y, 0);
});

test("a supported box records actual impulses on both dynamic sides of a stack", () => {
  const top = cube();
  top.segments[0]!.neutral.position.y = 2;
  const input = F.input([F.body("bottom", cube(), 0.1), F.body("top", top, 0.1)], 0.1);
  input.floor = 0.5;
  input.gravity.y = -9.81;
  const result = simulateRigidScene(input);
  assert.ok(result.success);
  const hit = result.value.contacts.find((row) => row.a.body === "bottom" && row.b.body === "top");
  assert.ok(hit);
  const applied = hit.samples![0]!.appliedImpulse!;
  assert.ok(applied.a > 0 && applied.b > 0);
  assert.ok(result.value.contacts.some((row) => row.a.body === "floor" && row.b.body === "bottom"));
  assert.equal(result.value.recomputedSteps, 12);
});

test("a finite floor refuses escape with only the completed prefix", () => {
  const input = F.input([F.body("cube", cube(), 0.1)], 0.1);
  input.floorBounds.max.x = 0.55;
  input.impulses.push({ body: "cube", bone: "root", step: 1, point: { x: 0, y: 1, z: 0 },
    impulse: { x: 1, y: 0, z: 0 } });
  const result = simulateRigidScene(input);
  assert.ok(!result.success && result.value);
  assert.equal(result.errors[0]!.kind, "floor-domain");
  assert.ok(result.value.end > 0 && result.value.end < input.duration);
  assert.equal(result.value.frames.length, result.value.end * input.rate + 1);
});
