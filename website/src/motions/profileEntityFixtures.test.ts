import { UNSTAGED_ENTITY_LAWS } from "@automovie/gallery";
import assert from "node:assert/strict";
import { test } from "vitest";

import { profileEntityFixtures } from "../../build/profileEntityFixtures";

/** Snapshot numbers immediately so a mutable result cannot mask a stale read. */
function channels(value: unknown): number[] {
  if (typeof value === "number") return [value];
  if (value === null || typeof value !== "object") return [];
  return Object.values(value).flatMap(channels);
}

const fixtures = profileEntityFixtures();

for (const name of new Set([
  ...Object.keys(UNSTAGED_ENTITY_LAWS),
  ...fixtures.keys(),
  "AutoMovieMotionMachine.stroke:piston",
  "AutoMovieMotionMachine.stroke:bridge",
  "AutoMovieMotionMachine.stroke:wheel",
  "AutoMovieMotionMachine.pickAndPlace:crane",
]))
  test(name + " produces motion and replays after out-of-order seeks", async () => {
    const prepare = fixtures.get(name);
    assert.ok(prepare, "Missing native input for " + name);
    const plan = await prepare();
    assert.ok(Number.isFinite(plan.duration) && plan.duration > 0);
    const late = plan.read(plan.duration);
    const last = channels(late);
    const middle = channels(plan.read(0.37 * plan.duration));
    const start = plan.read(0);
    const first = channels(start);
    const again = channels(plan.read(plan.duration));
    for (const frame of [first, middle, last, again]) {
      assert.ok(frame.length > 0, "No sampled channels");
      assert.ok(frame.every(Number.isFinite), "Non-finite SDK sample");
    }
    // Absolute round-off allowance on the same input, in SDK channel units.
    assert.equal(again.length, last.length);
    assert.ok(last.every((n, i) => Math.abs(n - again[i]!) < 1e-12), "History-dependent endpoint");
    assert.ok([middle, last].some((frame) =>
      frame.some((n, i) => i < first.length && Math.abs(n - first[i]!) > 1e-12),
    ), "The sampled channels never moved");

    // These observers must see the cache event, not just the moving body.
    if (name === "AutoMovieMotionProp.pocketed") {
      assert.ok(start && typeof start === "object" && "pocket" in start && start.pocket === null);
      assert.ok(late && typeof late === "object" && "pocket" in late && late.pocket === "catch");
    }
    if (name === "AutoMovieMotionProp.toppled") {
      assert.ok(start && typeof start === "object" && "pins" in start && start.pins === null);
      assert.ok(late && typeof late === "object" && "pins" in late);
      assert.deepEqual(late.pins, ["pin"]);
    }
    if (name === "AutoMovieMotionProp.goals") {
      assert.ok(start && typeof start === "object" && "scored" in start && start.scored === false);
      assert.ok(late && typeof late === "object" && "scored" in late && late.scored === true);
    }
  });
