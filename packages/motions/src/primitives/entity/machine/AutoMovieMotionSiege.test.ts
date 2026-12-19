import {
  AutoMovieArchetypeStageStoneProp,
  AutoMovieArchetypeTrebuchet,
} from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMovementRigid,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionProp } from "../prop/AutoMovieMotionProp";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionSiege } from "./AutoMovieMotionSiege";

function siegeRig() {
  const trebuchetModel = requireArchetypeFixture(AutoMovieArchetypeTrebuchet.create({ id: "trebuchet" }));
  const stoneModel = requireArchetypeFixture(AutoMovieArchetypeStageStoneProp.create({ id: "stone" }));
  const d = trebuchetModel.dimensions;
  return {
    trebuchet: AutoMovieCoreEntity.fromModel(trebuchetModel),
    stone: AutoMovieCoreEntity.fromModel(stoneModel),
    mechanics: {
      armLength: d.armLength!,
      shortArm: d.shortArm!,
      armMass: d.armMass!,
      counterweight: d.counterweight!,
      projectile: d.projectile!,
      cocked: d.cocked!,
      release: d.release!,
    },
  };
}

/** A trebuchet cocks, releases its beam and launches its stone from the pouch. */
test("trebuchet winds, releases and launches its stone", (): void => {
  const { trebuchet, stone, mechanics } = siegeRig();
  const plan = AutoMovieMotionSiege.trebuchet({
    trebuchet,
    placement: movementRig.ORIGIN,
    stone,
    mechanics,
    cock: { start: 0, end: 1 },
    pin: { link: "pin", start: 0.9, end: 1.2, travel: 0.3 },
    releaseTime: 1.2,
    end: 6,
    floor: 0,
  });
  const engine: IAutoMovieMotionEntityPlan = playMovementRig(plan.trebuchet);
  assert.ok(engine.instants.some(({ name }) => name === "launch"));
  const flight: IAutoMovieMotionEntityPlan = playMovementRig(plan.stone);
  assert.ok(flight.instants.some(({ name }) => name === "landing"));
  assert.ok((plan.stone.end ?? 0) >= 1.2);
});

/** A wall break replaces the standing wall with pieces falling to the floor. */
test("wallBreak breaks the wall where the projectile lands", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const wall = movementRig.entity("wall", [
    movementRig.bone("base", null, zero, { type: "fixed" }),
  ]);
  const wallMovement = AutoMovieMotionProp.articulate({
    entity: wall,
    placement: movementRig.ORIGIN,
    tracks: [],
  });
  const { stone } = siegeRig();
  const projectile: IAutoMovieMotionMovementRigid = {
    type: "rigid",
    bodies: [{
      entity: stone,
      shape: { type: "round", radius: 0.08, gyration: 2 / 3 },
      from: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      velocity: { x: 0, y: 0, z: 2 },
      start: 0,
    }],
    planes: [{ point: zero, normal: { x: 0, y: 1, z: 0 } }],
    end: 2,
  };
  const corners: IAutoMovieVector3[] = [0, 1].flatMap((x) =>
    [0, 1].flatMap((y) => [0, 1].map((z) => ({ x, y, z }))),
  );
  const sites: IAutoMovieVector3[] = [
    { x: 0.25, y: 0.5, z: 0.5 },
    { x: 0.75, y: 0.5, z: 0.5 },
  ];
  const moved = playMovement(
    AutoMovieMotionSiege.wallBreak({
      wall: wallMovement,
      projectile,
      geometry: { corners, sites },
      end: 3,
      floor: 0,
    }),
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
});
