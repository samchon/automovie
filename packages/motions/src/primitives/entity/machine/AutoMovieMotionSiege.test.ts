import {
  AutoMovieArchetypeStageStoneProp,
  AutoMovieArchetypeTrebuchet,
} from "@automovie/archetypes";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionMovementRigid,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionProp } from "../prop/AutoMovieMotionProp";
import { movementRig } from "../../../internal/test/motions/movementRig";
import {
  type IMovementModel,
  movementDimensions,
  movementModel,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";
import { AutoMovieMotionSiege } from "./AutoMovieMotionSiege";

function siegeRig() {
  const trebuchetModel = movementModel(
    AutoMovieArchetypeTrebuchet.create({
      location: { file: "packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.test.ts", line: 26, column: 5 },
      id: "trebuchet",
      release: 70,
      armMass: 450,
      frameWidth: 2,
      winchRadius: 0.4,
      winchRatio: 15,
      mass: 6000,
    }, 11),
  );
  const stoneModel = movementModel(
    AutoMovieArchetypeStageStoneProp.create({
      location: { file: "packages/motions/src/primitives/entity/machine/AutoMovieMotionSiege.test.ts", line: 38, column: 5 },
      id: "stone",
    }, 11),
  );
  const d = movementDimensions(trebuchetModel);
  return {
    trebuchet: trebuchetModel,
    stone: stoneModel,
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
    trebuchet: trebuchet.reference,
    placement: movementRig.ORIGIN,
    stone: stone.reference,
    shape: { type: "upright" },
    armLink: "arm",
    pouchSite: "pouch",
    mechanics,
    cock: { start: 0, end: 1 },
    pin: { link: "pin", start: 0.9, end: 1.2, travel: 0.3 },
    releaseTime: 1.2,
    end: 6,
    floor: 0,
  });
  const engine: IAutoMovieMotionEntityPlan = playMovementRig(plan.trebuchet, trebuchet);
  assert.ok(engine.instants.some(({ name }) => name === "launch"));
  const flight: IAutoMovieMotionEntityPlan = playMovementRig(plan.stone, trebuchet, stone);
  assert.ok(flight.instants.some(({ name }) => name === "landing"));
  assert.ok((plan.stone.end ?? 0) >= 1.2);
});

/** A wall break replaces the standing wall with pieces falling to the floor. */
test("wallBreak breaks the wall where the projectile lands", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const wall: IMovementModel = movementModel(movementRig.entity("wall", [
    movementRig.bone("base", null, zero, { type: "fixed" }),
  ]));
  const wallMovement = AutoMovieMotionProp.articulate({
    model: wall.reference,
    placement: movementRig.ORIGIN,
    tracks: [],
  });
  const { stone } = siegeRig();
  const projectile: IAutoMovieMotionMovementRigid = {
    type: "rigid",
    bodies: [{
      model: stone.reference,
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
    wall,
    stone,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
});
