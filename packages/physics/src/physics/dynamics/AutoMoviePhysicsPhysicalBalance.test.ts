import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMoviePhysicsPhysicalBalance as Balance } from "./AutoMoviePhysicsPhysicalBalance";

const input: Balance.IPrepareDisturbanceSpanInput = {
  seconds: 0.2, mass: 75, gravity: 9.81, omega: Math.sqrt(9.81 / 0.9),
  center: { x: 0, y: 0.9, z: 0 }, velocity: { x: 0, y: 0, z: 1.2 },
  feet: (["left", "right"] as const).map((side) => ({
    bone: side + "Foot", side,
    frame: { origin: { x: side === "left" ? 0.1 : -0.1, z: 0 }, forward: { x: 0, z: 1 } },
    polygon: [{ x: -0.12, y: -0.05 }, { x: 0.12, y: -0.05 }, { x: 0.12, y: 0.05 }, { x: -0.12, y: 0.05 }],
  })),
  authored: { position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 } },
  floor: 0, maximumStep: 0.6, reactionSeconds: 0.1,
};

test("a transported span retains its swing timing and the recoverable side of the speed boundary", () => {
  const result = Balance.prepareDisturbanceSpan(input);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const plan = result.value;
  const copy: Balance.ISpan = JSON.parse(JSON.stringify(plan));
  const at = Balance.bind(copy);
  assert.equal(copy.swings[0]!.start, input.seconds + input.reactionSeconds!);
  assert.ok(plan.maximumSpeed !== undefined && plan.maximumSpeed >= input.velocity.z && plan.maximumSpeed < 3.5);
  const fast = Balance.prepareDisturbanceSpan(input, { outcome: "step" });
  if (!fast.success) assert.fail(JSON.stringify(fast.errors));
  assert.equal(fast.value.maximumSpeed, undefined);
  assert.deepEqual(fast.value.branches, plan.branches);
  for (const time of [plan.end, copy.swings[0]!.start, 0.4, 0.2])
    assert.deepEqual(at(time), Balance.sample(plan, time));
  const fall = Balance.prepareDisturbanceSpan({ ...input, velocity: { ...input.velocity, z: 3.5 } });
  if (!fall.success) assert.fail(JSON.stringify(fall.errors));
  assert.equal(fall.value.branches.at(-1)!.kind, "fall");
  assert.equal(fall.value.maximumSpeed, plan.maximumSpeed);
});

test("bad timing and support data return placement errors", () => {
  for (const bad of [{ reactionSeconds: -1 }, { mass: 0 }, { feet: [] }, { maximumStep: Infinity }]) {
    const result = Balance.prepareDisturbanceSpan({ ...input, ...bad });
    assert.ok(!result.success && result.errors[0]!.path === "disturbance");
  }
});
