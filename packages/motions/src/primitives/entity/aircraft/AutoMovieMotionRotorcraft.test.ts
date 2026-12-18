import { AutoMovieArchetypeHelicopter } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionRotorcraft } from "./AutoMovieMotionRotorcraft";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * The stock helicopter autorotates from 5 m to the ground: it touches down with
 * its skids on the floor, its rotor turning the asked way all the way, and the
 * hub stays on the mast.
 */
test("the autorotation lands the stock helicopter archetype on its skids, turning its main rotor", (): void => {
  const helicopter = requireArchetypeFixture(
    AutoMovieArchetypeHelicopter.create(),
  );
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(helicopter);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionRotorcraft.autorotate({
      entity,
      rotor: "mainRotor",
      descent: {
        position: { x: 0, y: 5, z: 2 },
        velocity: { x: 2, y: -1, z: 0 },
        time: 12,
        heading: 90,
        pitch: 0,
        speed: 3,
        spin: "clockwise",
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
    }),
  );
  const touchdown: IAutoMovieMotionPose<string> = plan.pose(16);
  assert.ok(
    Math.abs(touchdown.root.position.y) <= 1e-10,
    `${touchdown.root.position.y}`,
  );
  // Clockwise seen from above: the travel about +Y runs negative.
  assert.ok(
    (touchdown.travels.mainRotor ?? 0) < -360,
    `${touchdown.travels.mainRotor}`,
  );
  const hub = AutoMovieCoreEntity.prepare(entity).pose(touchdown).links
    .mainRotor!;
  const drawn = helicopter.affordance("mainRotor").frame.translation;
  assert.ok(
    Math.abs(hub.position.y - drawn.y) <= 1e-9 &&
      Math.abs(hub.position.x - touchdown.root.position.x) <= 1e-9,
    JSON.stringify(hub.position),
  );
});
