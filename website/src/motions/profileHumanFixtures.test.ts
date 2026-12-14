import assert from "node:assert/strict";
import { test } from "vitest";

import { profileHumanPlans } from "../../build/profile-human";

const plans = profileHumanPlans();

/** Roundoff for repeat reads of the same channels in their native SDK units. */
const epsilon = 1e-12;

function values(frame: unknown): number[] {
  if (typeof frame === "number") return [frame];
  if (frame === null || typeof frame !== "object") return [];
  return Object.values(frame).flatMap(values);
}

function moved(before: unknown, after: unknown): boolean {
  const a = values(before);
  const b = values(after);
  assert.ok(a.length && b.length && a.every(Number.isFinite) && b.every(Number.isFinite));
  return a.length !== b.length || a.some((value, index) => Math.abs(value - b[index]!) > epsilon);
}

/** The cover is open throughout. The leaf travels only while the hand pinches it. */
test("turning the leaf changes the page drive independently of the book cover", async () => {
  const turn = plans.get("turnPage");
  assert.ok(turn);
  const plan = await turn.prepare();
  assert.ok(Math.abs(plan.duration - 1.5) < epsilon);
  for (const [time, angle] of [[1.5, 180], [0, 0], [1.125, 180], [0.5, 0], [1.5, 180]] as const) {
    const sample = plan.read(time);
    assert.ok(Array.isArray(sample));
    assert.equal(sample.length, 3);
    assert.ok(Math.abs(sample[2].hinge - 180) < epsilon);
    assert.ok(Math.abs((sample[2].page ?? 0) - angle) < epsilon);
  }
});

/** A two-beat bar at 120 beats per minute plus the preparatory beat. */
test("the conductor moves the held baton and replays the same beat after a reverse seek", async () => {
  const conduct = plans.get("conduct");
  assert.ok(conduct);
  const plan = await conduct.prepare();
  assert.ok(Math.abs(plan.duration - 1.5) < epsilon);
  const down = structuredClone(plan.read(0.5));
  const up = plan.read(1);
  assert.ok(Array.isArray(down) && Array.isArray(up));
  assert.equal(down.length, 2);
  assert.ok(moved(down[0], up[0]), "the performer kept a static pose");
  assert.ok(moved(down[1], up[1]), "the baton did not follow the conducting hand");
  plan.read(0);
  assert.ok(!moved(down, plan.read(0.5)));
});

/** Both carriers share one prop. Its 35 mm translation ends before the settle. */
test("the paired load keeps one trajectory on the two performers' clock", async () => {
  const carry = plans.get("carryWorkLoad");
  assert.ok(carry);
  assert.equal(carry.actionCount, 2);
  const plan = await carry.prepare();
  assert.ok(Math.abs(plan.duration - 1.5) < epsilon);
  const end = structuredClone(plan.read(1.5));
  const start = plan.read(0);
  const arrival = plan.read(1.2);
  assert.ok(Array.isArray(end) && Array.isArray(start) && Array.isArray(arrival));
  assert.equal(end.length, 3);
  assert.ok(moved(start[0], end[0]));
  assert.ok(moved(start[1], end[1]));
  assert.ok(Math.abs(start[2].position.z - 0.36) < epsilon);
  assert.ok(Math.abs(arrival[2].position.z - 0.395) < epsilon);
  assert.ok(Math.abs(end[2].position.z - 0.395) < epsilon);
  assert.ok(!moved(end, plan.read(1.5)));
});
