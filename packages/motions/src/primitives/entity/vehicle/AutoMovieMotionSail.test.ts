import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionSail } from "./AutoMovieMotionSail";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

/** On a beam reach a hull makes way along its heading and drifts to leeward. */
test("a hull on a beam reach sails ahead and makes leeway downwind", (): void => {
  // Any rigid model stands for the boat: only its root sails.
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()),
  );
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSail.steady({
      entity,
      start: 0,
      end: 10,
      hull: {
        mass: 150,
        length: 3.8,
        beam: 1.4,
        wetted: 3,
        metacentre: 0.8,
        keel: 0.25,
        depth: 0.5,
        vanishing: 90,
      },
      sails: [{ area: 6, height: 2 }],
      // Blowing toward +X while the boat heads +Z.
      wind: { x: 5, y: 0, z: 0 },
      heading: 0,
    }),
  );
  const from: IAutoMovieVector3 = plan.pose(5).root.position;
  const to: IAutoMovieVector3 = plan.pose(10).root.position;
  assert.ok(to.z - from.z > 1, `it makes ${to.z - from.z} m ahead in 5 s`);
  assert.ok(to.x - from.x >= 0, "it drifts to windward");
  assert.ok(to.x - from.x < to.z - from.z, "it drifts more than it sails");
});
