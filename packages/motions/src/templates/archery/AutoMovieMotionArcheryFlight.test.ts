import { AutoMovieArchetypeArrow } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionArcheryFlight } from "./AutoMovieMotionArcheryFlight";
import { playMovement } from "../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../internal/test/requireArchetypeFixture";

/** An arrow's flight leaves along its velocity and stays after the ground or target impact. */
test("archery flight prepare declares the arrow's world flight and target set", (): void => {
  const arrow = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeArrow.create({ id: "arrow" })),
  );
  const movement = AutoMovieMotionArcheryFlight.prepare({
    entity: arrow,
    motion: {
      origin: { x: 0, y: 1.2, z: 0 },
      velocity: { x: 0, y: 0, z: 20 },
      start: 0,
      duration: 1,
      length: 0.78,
      embed: 0.1,
      floor: 0,
    },
  });
  assert.equal(movement.type, "rigid");
  assert.equal(movement.bodies[0]?.entity, arrow);
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
});
