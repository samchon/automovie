import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionSpacecraft } from "./AutoMovieMotionSpacecraft";
import { playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

// Any rigid model stands for the craft: only its root is flown.
const craft = (): IAutoMovieEntity =>
  AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()),
  );

/**
 * A craft turning in place keeps its position and ends at the asked attitude.
 */
test("a slew turns the craft in place from one attitude to the other", (): void => {
  const position: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const from: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const to: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(90);
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSpacecraft.slew({
      entity: craft(),
      position,
      turn: {
        from,
        to,
        start: 1,
        rate: 30,
        acceleration: 30,
        jerk: 60,
      },
    }),
  );
  // 90 degrees at 30 degrees per second is well over by 20 s.
  for (const time of [0, 1, 2.5, 20])
    assert.ok(
      AutoMovieCoreVector3.distance(plan.pose(time).root.position, position) <=
        1e-9,
      `the craft leaves its position at ${time} s`,
    );
  const degrees = (a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number =>
    (AutoMovieCoreQuaternion.angle(a, b) * 180) / Math.PI;
  assert.ok(degrees(plan.pose(0).root.rotation, from) <= 1e-6);
  assert.ok(degrees(plan.pose(20).root.rotation, to) <= 1e-6);
});

/** A powered landing reaches its pad at the authored touchdown. */
test("a powered landing sets the craft on its pad at touchdown", (): void => {
  const pad: IAutoMovieVector3 = { x: 5, y: 0, z: 0 };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSpacecraft.land({
      entity: craft(),
      course: {
        from: {
          position: { x: 0, y: 100, z: 0 },
          velocity: { x: 0, y: -5, z: 0 },
        },
        start: 0,
        pad,
        touchdown: 20,
        sink: 1,
        minimum: 0,
        maximum: 30,
        tilt: 45,
        gravity: 9.81,
      },
    }),
  );
  const landed: IAutoMovieVector3 = plan.pose(20).root.position;
  assert.ok(
    AutoMovieCoreVector3.distance(landed, pad) <= 1e-6,
    `the craft touches down ${AutoMovieCoreVector3.distance(landed, pad)} m off the pad`,
  );
});
