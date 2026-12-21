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

function chain(): Profile {
  const profile: Profile = F.sphere();
  const tip = structuredClone(profile.segments[0]!);
  tip.bone = "tip";
  tip.shapes[0]!.id = "tip-surface";
  tip.neutral.position.x = 1;
  profile.mass = 2;
  profile.centerOfMass.x = 0.5;
  profile.segments.push(tip);
  profile.joints.push({
    id: "middle", parent: "root", child: "tip", axes: [],
    parentFrame: { position: { x: 0.5, y: 0, z: 0 }, rotation: { ...tip.neutral.rotation } },
    childFrame: { position: { x: -0.5, y: 0, z: 0 }, rotation: { ...tip.neutral.rotation } },
  });
  return profile;
}

test("a passive link transmits an axial impulse without adding net linear momentum", () => {
  const input = F.input([F.body("chain", chain(), 1 / 120)], 1 / 120);
  input.substeps = 1;
  input.impulses.push({ body: "chain", bone: "tip", step: 1, point: { x: 1, y: 1, z: 0 },
    impulse: { x: 1, y: 0, z: 0 } });
  const result = simulateRigidScene(input);
  assert.ok(result.success);
  const { root, tip } = result.value.frames[1]!.bodies.chain!;
  // Equal inverse masses share the correction with Newton's 0.7 relaxation.
  assert.ok(Math.abs(root!.velocity.x - 0.35) < 1e-12);
  assert.ok(Math.abs(root!.velocity.x + tip!.velocity.x - 1) < 1e-12);
  assert.equal(root!.angularVelocity.z, 0);
  assert.equal(tip!.angularVelocity.z, 0);
  assert.equal(result.value.contacts.length, 0);
});

test("an ordered angular stop transfers a correcting moment to the parent", () => {
  const profile = chain();
  profile.joints[0]!.order = ["z", "y", "x"];
  const body = F.body("chain", profile, 1 / 120);
  body.targets[0]!.segments.tip!.rotation = { x: Math.sin(0.1), y: 0, z: 0, w: Math.cos(0.1) };
  const input = F.input([body], 1 / 120);
  input.substeps = 1;
  const result = simulateRigidScene(input);
  assert.ok(result.success);
  const { root, tip } = result.value.frames[1]!.bodies.chain!;
  assert.ok(root!.angularVelocity.x > 0);
  assert.ok(Math.abs(root!.angularVelocity.x + tip!.angularVelocity.x) < 1e-12);
});

test("invalid trees and active requests refuse before any passive simulation", () => {
  const profile = chain();
  const body = F.body("chain", profile, 1 / 120);
  const input = F.input([body], 1 / 120);
  profile.joints[0]!.child = "root";
  const cycle = simulateRigidScene(input);
  assert.ok(!cycle.success && cycle.errors[0]!.kind === "relationship" && cycle.value === null);
  profile.joints[0]!.child = "tip";
  body.targets[1]!.strength = 1;
  const motor = simulateRigidScene(input);
  assert.ok(!motor.success && motor.errors[0]!.kind === "target" && motor.value === null);
});

test.each([
  { strength: 1, override: undefined },
  { strength: 0.5, override: undefined },
  { strength: 1, override: 0.25 },
])("an angular motor respects each direction's impulse cap and preserves net spin momentum at $strength with override $override", ({ strength, override }) => {
  for (const sign of [-1, 1]) {
    const profile = chain();
    profile.joints[0]!.axes = [{ axis: "x", minimum: -1, maximum: 1, channel: "turn",
      stiffness: 1000, damping: 1, maximumTorque: 0.03, reverseTorque: 0.01 }];
    const body = F.body("chain", profile, 1 / 120);
    body.targets[1]!.strength = strength;
    if (override !== undefined) body.targets[1]!.jointStrength = { middle: override };
    body.targets[1]!.segments.tip!.rotation = { x: sign * Math.sin(0.25), y: 0, z: 0, w: Math.cos(0.25) };
    const input = F.input([body], 1 / 120);
    input.substeps = 1;
    const result = simulateRigidScene(input);
    assert.ok(result.success);
    const { root, tip } = result.value.frames[1]!.bodies.chain!;
    const momentum = tip!.angularVelocity.x * profile.segments[1]!.inertia.x;
    const expected = (sign > 0 ? 0.03 : -0.01) * (override ?? strength) / 120;
    assert.ok(Math.abs(momentum - expected) < 1e-12, `expected ${expected}, observed ${momentum}`);
    assert.ok(Math.abs(root!.angularVelocity.x + tip!.angularVelocity.x) < 1e-12);
    assert.deepEqual(result.value.tracking[0]!.saturated, ["x"]);
  }
});

test("only a positive impulse on the selected shape withdraws the bounded root drive", () => {
  const profile = cube();
  const root = profile.segments[0]!;
  const sole = structuredClone(root.shapes[0]!);
  sole.id = "sole";
  sole.transform.position.y = -0.25;
  root.contactShapes = [sole];
  const body = F.body("foot", profile, 2 / 120);
  body.complianceDuration = 0;
  body.maximumRootForce = 12;
  body.rootStiffness = 100;
  for (const target of body.targets.slice(1)) {
    target.strength = 1;
    target.segments.root!.position.x = 1;
  }
  body.releaseOnContact = { otherBody: "floor", shapes: ["sole"], otherShapes: ["floor"],
    start: 1 / 120, end: 1 / 120 };
  const input = F.input([body], 2 / 120);
  input.substeps = 1;
  input.floor = 0.251;
  const hit = simulateRigidScene(input);
  assert.ok(hit.success);
  assert.deepEqual(hit.value.steps.map((step) => step.released), [[], ["foot"], ["foot"]]);
  assert.ok(Math.abs(hit.value.frames[2]!.bodies.foot!.root!.velocity.x - 0.1) < 1e-12);
  body.releaseOnContact.shapes = ["surface"];
  const miss = simulateRigidScene(input);
  assert.ok(miss.success);
  assert.deepEqual(miss.value.steps[2]!.released, []);
  // Step 1's floor push lifts the root in +Y; at step 2 the isotropic 3D root
  // drive caps ||impulse|| = maximumRootForce * dt = 0.1 along the predicted 3D error.
  const f1 = miss.value.frames[1]!.bodies.foot!.root!;
  const f2 = miss.value.frames[2]!.bodies.foot!.root!;
  const ex = 1 - (f1.position.x + f1.velocity.x / 120);
  const ey = 1 - (f1.position.y + f1.velocity.y / 120);
  const ez = -(f1.position.z + f1.velocity.z / 120);
  const norm = Math.hypot(ex, ey, ez);
  assert.ok(ey < 0, "step 1 floor impulse lifts the root above target.y");
  const expectedDx = 0.1 * (ex / norm);
  const expectedDy = 0.1 * (ey / norm);
  assert.ok(Math.abs(f2.velocity.x - (f1.velocity.x + expectedDx)) < 1e-12);
  assert.ok(Math.abs(f2.velocity.y - (f1.velocity.y + expectedDy + miss.value.contacts[1]!.impulse!)) < 1e-12);
  assert.ok(Math.abs(Math.hypot(f2.velocity.x - f1.velocity.x, f2.velocity.y - f1.velocity.y - miss.value.contacts[1]!.impulse!, f2.velocity.z - f1.velocity.z) - 0.1) < 1e-12);
  body.releaseOnContact.shapes = ["unknown"];
  assert.equal(simulateRigidScene(input).success, false);
});

test("scales the isotropic 3D root drive cap by target strength and post-contact softening", () => {
  for (const strength of [1, 0.5]) {
    const body = F.body("cube", cube(), 1 / 120);
    body.complianceDuration = 0;
    body.maximumRootForce = 12;
    body.rootStiffness = 1000;
    body.targets[1]!.strength = strength;
    body.targets[1]!.segments.root!.position.x = 1;
    body.targets[1]!.segments.root!.position.y = 2;
    const input = F.input([body], 1 / 120);
    input.substeps = 1;
    const result = simulateRigidScene(input);
    assert.ok(result.success);
    const v = result.value.frames[1]!.bodies.cube!.root!.velocity;
    const cap = strength * 12 / 120;
    assert.ok(Math.abs(Math.hypot(v.x, v.y, v.z) - cap) < 1e-12);
    assert.ok(Math.abs(v.x - cap / Math.SQRT2) < 1e-12);
    assert.ok(Math.abs(v.y - cap / Math.SQRT2) < 1e-12);
  }
  // Post-contact softening caps a saturated root drive at complianceStrength * maximumRootForce,
  // and recovers cleanly when complianceStrength = 0 expires mid-step across substeps.
  for (const [complianceStrength, expectedSoftSubstep] of [[0.3, 0.3 * 12 / 240], [0, 0]] as const) {
    const body = F.body("pad", cube(), 2 / 120);
    // Contact on step 1 substep 0 (end = 1/240) lifts the box clear of the floor
    // and softens through time < 3/240 (step 1 substep 1 and step 2 substep 0),
    // expiring mid-step at step 2 substep 1 (time = 3/240).
    body.complianceDuration = 2 / 240;
    body.complianceStrength = complianceStrength;
    body.maximumRootForce = 12;
    body.rootStiffness = 1000;
    for (const target of body.targets.slice(1)) {
      target.strength = 1;
      target.segments.root!.position.x = 1;
    }
    const input = F.input([body], 2 / 120);
    input.substeps = 2;
    input.floor = 0.5005;
    // Small upward impulse lets substep 0 register a positive floor contact impulse
    // and lift clear of the floor before substep 1 without refreshing softening.
    input.impulses.push({
      body: "pad", bone: "root", step: 1,
      point: { x: 0, y: 1, z: 0 }, impulse: { x: 0, y: 0.05, z: 0 },
    });
    const result = simulateRigidScene(input);
    assert.ok(result.success);
    assert.equal(result.value.contacts.length, 4, "only step 1 substep 0 contacts the floor");
    const f1 = result.value.frames[1]!.bodies.pad!.root!;
    const f2 = result.value.frames[2]!.bodies.pad!.root!;
    // Step 1: full substep 0 (0.05) + softened substep 1.
    assert.ok(Math.abs(f1.velocity.x - (12 / 240 + expectedSoftSubstep)) < 1e-4, `strength=${complianceStrength} f1.vx=${f1.velocity.x}`);
    // Step 2: softened substep 0 + recovered full substep 1 (0.05) after mid-step expiry.
    assert.ok(Math.abs(f2.velocity.x - f1.velocity.x - (expectedSoftSubstep + 12 / 240)) < 1e-4, `strength=${complianceStrength} dv2=${f2.velocity.x - f1.velocity.x}`);
  }
});

test("a simulation-only pad transmits floor load to its segment without adding another mass", () => {
  const profile = F.sphere();
  const root = profile.segments[0]!;
  const pad = structuredClone(root.shapes[0]!);
  pad.id = "sole";
  pad.transform.position.y = -0.5;
  root.contactShapes = [pad];
  const input = F.input([F.body("foot", profile, 1 / 120)], 1 / 120);
  input.floor = 0.401;
  input.substeps = 1;
  const result = simulateRigidScene(input);
  assert.ok(result.success);
  const hit = result.value.contacts[0]!;
  assert.equal(hit.b.shape, "sole");
  assert.ok(hit.impulse! > 0);
  assert.ok(Math.abs(result.value.frames[1]!.bodies.foot!.root!.velocity.y - hit.impulse!) < 1e-12);
  root.shapes.push(pad);
  assert.equal(simulateRigidScene(input).success, false);
});

test("overlapping shapes on one rigid mass never collide and every shape must stay over the floor", () => {
  const profile = F.sphere();
  const root = profile.segments[0]!;
  const pad = structuredClone(root.shapes[0]!);
  pad.id = "pad";
  pad.transform.position.x = 0.1;
  root.shapes.push(pad);
  const input = F.input([F.body("compound", profile, 1 / 120)], 1 / 120);
  const result = simulateRigidScene(input);
  assert.ok(result.success);
  assert.equal(result.value.contacts.length, 0);
  input.floorBounds.max.x = 0.15;
  const escape = simulateRigidScene(input);
  assert.ok(!escape.success && escape.errors[0]!.kind === "floor-domain");
});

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

test("a later impulse follows the translated segment and a sustained load ends at its named boundary", () => {
  const input = F.input([F.body("cube", cube(), 3 / 120)], 3 / 120);
  const point = { x: 0, y: 0, z: 0 };
  input.forces = [{ body: "cube", bone: "root", start: 0, end: 1 / 120, point, force: { ...point, x: 120 } }];
  input.impulses = [{ body: "cube", bone: "root", step: 2, pointFrame: "bone", point,
    impulse: { ...point, y: 1 } }];
  const result = simulateRigidScene(input);
  assert.ok(result.success);
  const end = result.value.frames[3]!.bodies.cube!.root!;
  assert.ok(Math.abs(end.velocity.x - 1) < 1e-12);
  assert.ok(Math.abs(end.velocity.y - 1) < 1e-12);
  assert.equal(end.angularVelocity.z, 0);
  input.forces[0]!.end = 1 / 240;
  const failure = simulateRigidScene(input);
  assert.ok(!failure.success && failure.value === null);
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
  const address = result.errors[0]!.location!;
  assert.equal(address.subject, "cube");
  assert.ok(address.filmTime! > result.value.end && address.filmTime! <= result.value.frames.length / input.rate);
  assert.ok(result.value.end > 0 && result.value.end < input.duration);
  assert.equal(result.value.frames.length, result.value.end * input.rate + 1);
});
