import { AutoMovieArchetypeHelicopter } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type { IAutoMovieEntity, IAutoMovieMotionPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionRotorcraft } from "./AutoMovieMotionRotorcraft";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * Pin that the autorotation law turns the stock helicopter archetype's rotor.
 *
 * The archetype's origin is on the ground under its mast and its main rotor
 * is a continuous crank about the body's `+Y`, the link the law binds. The
 * descent's keys run from a 5 m entry to touchdown on the ground at `Y = 0`,
 * where the skids rest; the rotor accumulates signed travel throughout.
 */
test("the autorotation law lands the stock helicopter archetype on its skids, turning its main rotor", (): void => {
  const helicopter = requireArchetypeFixture(AutoMovieArchetypeHelicopter.create());
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(helicopter);
  const result = AutoMovieMotionRotorcraft.autorotate({
    entity,
    rotor: "mainRotor",
    descent: {
      position: { x: 0, y: 5, z: 2 },
      velocity: { x: 2, y: -1, z: 0 },
      time: 12,
      ground: 0,
      heading: 90,
      pitch: 0,
      speed: 3,
      spin: "clockwise",
      flare: 2,
      sink: 1,
      keys: [
        {
          time: 14,
          position: { x: 4, y: 2, z: 2 },
          velocity: { x: 2, y: -2, z: 0 },
          pitch: -20,
          speed: 5,
        },
        {
          time: 15,
          position: { x: 5.5, y: 0.5, z: 2 },
          velocity: { x: 1, y: -1, z: 0 },
          pitch: -8,
          speed: 7,
        },
        {
          time: 16,
          position: { x: 6, y: 0, z: 2 },
          velocity: { x: 0, y: -0.25, z: 0 },
          pitch: 0,
          speed: 1,
        },
      ],
    },
  });
  if (!result.success) assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const plan = result.value;
  assert(plan !== null);
  const touchdown: IAutoMovieMotionPose<string> = plan.pose(16);
  assert.ok(Math.abs(touchdown.root.position.y) <= 1e-10, `${touchdown.root.position.y}`);
  // Clockwise seen from above: the travel about +Y runs negative.
  assert.ok((touchdown.travels.mainRotor ?? 0) < -360, `${touchdown.travels.mainRotor}`);
  // The posed hub stays on the mast, at the drawn hub's height over the skids.
  const hub = AutoMovieCoreEntity.prepare(entity).pose(touchdown).links.mainRotor!;
  const drawn = helicopter.affordance("mainRotor").frame.translation;
  assert.ok(
    Math.abs(hub.position.y - drawn.y) <= 1e-9 &&
      Math.abs(hub.position.x - touchdown.root.position.x) <= 1e-9,
    JSON.stringify(hub.position),
  );
});
