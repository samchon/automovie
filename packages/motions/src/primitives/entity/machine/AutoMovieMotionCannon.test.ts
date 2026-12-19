import {
  AutoMovieArchetypeCannon,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionCannon } from "./AutoMovieMotionCannon";
import { playMovement } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** recoil runs the carriage back from battery and returns it on the run-up. */
test("cannon recoil declares the backward travel, elevation and return to battery", (): void => {
  const entity = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeCannon.create({ kind: "fieldGun", id: "gun" })),
  );
  const movement = AutoMovieMotionCannon.recoil({
    entity,
    placement: ORIGIN,
    recoil: {
      link: "recoil",
      start: 0,
      travel: 0.8,
      mass: 900,
      shot: { mass: 2.7, speed: AutoMovieMotionCannon.MUZZLE_VELOCITIES.fieldGun },
    },
    elevation: { link: "elevation", value: 0 },
    runUp: { start: 1.5, end: 2.5 },
  });
  assert.equal(movement.type, "entity");
  assert.deepEqual(
    (movement.travels ?? []).map(({ type }) => type),
    ["recoil", "held", "track"],
  );
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
});

/** shot bounds the round shot from the gun's muzzle over the supplied ground. */
test("cannon shot declares flight from the gun muzzle over level ground", (): void => {
  const gun = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeCannon.create({ kind: "fieldGun", id: "gun" })),
  );
  const shot = AutoMovieCoreEntity.fromModel(
    requireArchetypeFixture(AutoMovieArchetypeSphericalBall.create()),
  );
  const recoil = AutoMovieMotionCannon.recoil({
    entity: gun,
    placement: ORIGIN,
    recoil: {
      link: "recoil",
      start: 0,
      travel: 0.8,
      mass: 900,
      shot: { mass: 2.7, speed: AutoMovieMotionCannon.MUZZLE_VELOCITIES.fieldGun },
    },
  });
  const movement = AutoMovieMotionCannon.shot({
    entity: shot,
    gun: recoil,
    speed: AutoMovieMotionCannon.MUZZLE_VELOCITIES.fieldGun,
    calibre: 0.085,
    ground: { height: 0, restitution: 0.2, friction: 0.5 },
    end: 2,
  });
  assert.equal(movement.type, "rigid");
  assert.equal(movement.bodies[0]?.entity, shot);
  const moved = playMovement(movement);
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
});
