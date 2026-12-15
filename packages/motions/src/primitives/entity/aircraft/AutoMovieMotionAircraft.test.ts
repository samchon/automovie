import { AutoMovieArchetypeAircraft } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionAircraft } from "./AutoMovieMotionAircraft";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/**
 * Pin that the fixed-wing flight law flies the stock aircraft archetype.
 *
 * The archetype's origin is on the ground under its main wheels, so a
 * takeoff from a runway at `Y = 0` rolls with the wheels on it until
 * rotation. With no propeller bound the law moves the root only; the
 * propeller's crank stays at rest.
 * The ground run follows the POH's distance: a 172S at maximum weight lifts
 * off 960 ft from brake release, about 1.3 m/s^2 to a 55 KIAS rotation.
 */
test("the fixed-wing flight law rolls and lifts the stock aircraft archetype off the runway", (): void => {
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeAircraft.create()),
  );
  const result = AutoMovieMotionAircraft.flight({
    entity,
    course: {
      start: {
        position: { x: 0, y: 0, z: 0 },
        heading: 0,
        climb: 0,
        speed: 0,
        time: 4,
      },
      acceleration: 1.4,
      deceleration: 1.4,
      legs: [
        {
          type: "takeoff",
          rotate: 28,
          pitch: 8,
          duration: 2,
          climb: 10,
          speed: 32,
          height: 15,
        },
      ],
    },
  });
  if (!result.success) assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const plan: IAutoMovieMotionEntityPlan<string> = result.value;
  assert.deepEqual(
    plan.instants.map(({ name }) => name),
    ["leg1Start", "rotate", "liftoff"],
  );
  // 28 m/s from rest at 1.4 m/s^2 is a 20 s roll on the runway.
  const rotate: number = plan.instants[1]!.time;
  assert.ok(Math.abs(rotate - 24) <= 1e-9, `${rotate}`);
  const rolling: IAutoMovieMotionPose<string> = plan.pose(rotate - 1);
  assert.ok(Math.abs(rolling.root.position.y) <= 1e-9, `${rolling.root.position.y}`);
  assert.ok(plan.pose(plan.end).root.position.y > 10);
  assert.deepEqual(plan.pose(plan.end).travels, {});
});
