import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionFrog } from "./AutoMovieMotionFrog";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";

/** A frog hops on its spring leg and names each flight's phases. */
test("hop bounces the frog on its spring for the authored hops", (): void => {
  const moved = playMovement(
    AutoMovieMotionFrog.hop({
      start: 0,
      mass: 0.2,
      stiffness: 120,
      leg: 0.18,
      apex: 0.15,
      distance: 0,
      count: 2,
      origin: { x: 0, y: 0, z: 0 },
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const body = moved.value.bodies[0]!;
  assert.ok(body.pose(0.4).root.position.y > 0.02);
  const names = body.instants.map(({ name }) => name);
  assert.ok(names.includes("apex1") && names.includes("touchdown3"), `${names}`);
});
