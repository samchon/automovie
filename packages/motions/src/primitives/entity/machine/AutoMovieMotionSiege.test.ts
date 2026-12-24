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

import { here } from "../../../internal/test/here";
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
      location: here(),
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
      location: here(),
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

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** A trebuchet wound for a second and let go 0.2 s later. */
function thrown() {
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
  const engine: ReturnType<typeof playMovementRig> = playMovementRig(plan.trebuchet, trebuchet);
  const flight: IAutoMovieMotionEntityPlan = playMovementRig(plan.stone, trebuchet, stone);
  return { engine, flight, mechanics, launch: instant(engine, "launch") };
}

/** The second at which a body publishes an instant. */
function instant(body: IAutoMovieMotionEntityPlan, name: string): number {
  const found = body.instants.find((candidate) => candidate.name === name);
  assert.ok(found, name);
  return found.time;
}

/** A trebuchet cocks, releases its beam and launches its stone from the pouch. */
test("trebuchet winds, releases and launches its stone", (): void => {
  const { engine, flight, mechanics, launch } = thrown();
  // The beam is wound to its cocked angle, waits there and swings up when let go.
  const arm = (at: number): number => engine.pose(at).travels.arm ?? 0;
  assert.ok(Math.abs(arm(0)) <= 1e-6 && Math.abs(arm(1) + mechanics.cocked) <= 1e-6 && Math.abs(arm(1.2) + mechanics.cocked) <= 1e-6);
  assert.ok(launch > 1.2 && Math.abs(arm(launch) - mechanics.release) <= 0.1, `it lets go at ${arm(launch)} degrees`);
  assert.ok(Math.abs((engine.pose(1.2).travels.pin ?? 0) - 0.3) <= 1e-6, "the pin is not drawn");
  // The stone leaves out of the pouch and then flies on its own.
  assert.ok(distance(flight.pose(launch).root.position, engine.frame("site", "pouch", launch)!.position) <= 0.005, "it is not thrown from the pouch");
  assert.ok(distance(flight.pose(launch + 0.5).root.position, engine.frame("site", "pouch", launch + 0.5)!.position) > 1);
  assert.ok(Math.abs(flight.pose(instant(flight, "landing")).root.position.y) <= 0.005, "it does not land on the floor");
});

/** The stone lies in the pouch while the beam is wound, waits and swings. */
test("trebuchet carries its stone in the pouch until the launch", (): void => {
  const { engine, flight, launch } = thrown();
  for (const at of [0, 0.5, 1, (1.2 + launch) / 2])
    assert.ok(distance(flight.pose(at).root.position, engine.frame("site", "pouch", at)!.position) <= 0.005, `the stone leaves the pouch at ${at} s`);
});

/** An aimed stone flies through the point it is thrown at. */
test("trebuchet throws its stone through the authored aim", (): void => {
  const { trebuchet, stone, mechanics } = siegeRig();
  const point: IAutoMovieVector3 = { x: 0, y: 3, z: 40 };
  const plan = AutoMovieMotionSiege.trebuchet({
    trebuchet: trebuchet.reference,
    placement: movementRig.ORIGIN,
    stone: stone.reference,
    shape: { type: "upright" },
    armLink: "arm",
    pouchSite: "pouch",
    mechanics,
    releaseTime: 0,
    end: 12,
    floor: 0,
    aim: { point, elevation: 45 },
  });
  const flight: IAutoMovieMotionEntityPlan = playMovementRig(plan.stone, trebuchet, stone);
  const landing: number = flight.instants.find(({ name }) => name === "landing")!.time;
  const nearest: number = Math.min(...Array.from({ length: 4001 }, (_, i) =>
    distance(flight.pose(landing * i / 4000).root.position, point)));
  assert.ok(nearest <= 0.05, `it passes ${nearest} m from its aim`);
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
      floor: -1,
    }),
    wall,
    stone,
  );
  assert.ok(moved.success, moved.success ? undefined : JSON.stringify(moved.errors));
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 2);
  // The wall breaks when the stone, a metre up, reaches the ground. Its pieces
  // stand until then and fall to a floor a metre lower.
  const landing: number = Math.sqrt(2 * (1 - 0.08) / 9.80665);
  assert.ok(moved.value.bodies.some(({ instants }) =>
    instants.some(({ name, time }) => name === "fracture" && Math.abs(time - landing) <= 0.01)), "it does not break at the landing");
  for (const piece of pieces) {
    assert.ok(Math.abs(piece.start - landing) <= 0.01, `a piece leaves the wall at ${piece.start} s`);
    assert.ok(Math.abs(piece.pose(3).root.position.y + 1) <= 0.005, `a piece ends at ${piece.pose(3).root.position.y} m`);
  }
});

/** Pieces with given rates fly off from the strike; a shot that never lands breaks nothing. */
test("wallBreak sends its pieces off at their own rates and refuses a shot that does not land", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const wall: IMovementModel = movementModel(movementRig.entity("rampart", [
    movementRig.bone("base", null, zero, { type: "fixed" }),
  ]));
  const { stone } = siegeRig();
  const struck = (end: number) => playMovement(
    AutoMovieMotionSiege.wallBreak({
      wall: AutoMovieMotionProp.articulate({ model: wall.reference, placement: { ...movementRig.ORIGIN, position: { x: 4, y: 2, z: 0 } }, tracks: [] }),
      projectile: {
        type: "rigid",
        bodies: [{
          model: stone.reference, shape: { type: "round", radius: 0.2, gyration: 2 / 5 },
          from: { position: { x: 0, y: 5.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, velocity: { x: 4, y: 0, z: 0 }, start: 1,
        }],
        planes: [{ point: zero, normal: { x: 0, y: 1, z: 0 } }],
        end,
      },
      geometry: {
        corners: [0, 3].flatMap((x) => [0, 1].flatMap((y) => [0, 0.5].map((z) => ({ x, y, z })))),
        sites: [0.5, 1.5, 2.5].map((x) => ({ x, y: 0.5, z: 0.25 })),
      },
      end: 6, floor: 0, velocities: [{ x: 1, z: 0 }, { x: 2, z: 0 }, { x: 3, z: 0 }],
    }),
    wall,
    stone,
  );
  const moved = struck(4);
  if (!moved.success) assert.fail(JSON.stringify(moved.errors));
  // It falls 5 m from the first second on.
  const landing: number = 1 + Math.sqrt(10 / 9.80665);
  const pieces = moved.value.bodies.filter((body) => body.piece !== undefined);
  assert.equal(pieces.length, 3);
  pieces.forEach((piece, i) => {
    assert.ok(Math.abs(piece.start - landing) <= 0.01, `piece ${i} leaves at ${piece.start} s`);
    const gone: number = piece.pose(landing + 0.3).root.position.x - piece.pose(landing).root.position.x;
    assert.ok(Math.abs(gone - 0.3 * (i + 1)) <= 0.05, `piece ${i} goes ${gone} m`);
    assert.ok(Math.abs(piece.pose(6).root.position.y) <= 0.005, `piece ${i} ends at ${piece.pose(6).root.position.y} m`);
  });
  assert.equal(struck(1.5).success, false);
});
