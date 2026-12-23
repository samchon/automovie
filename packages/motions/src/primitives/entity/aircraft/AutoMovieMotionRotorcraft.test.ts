import { AutoMovieArchetypeHelicopter } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { onTestFinished, test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionRotorcraft } from "./AutoMovieMotionRotorcraft";
import { type IMovementModel, movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { readRig } from "../../../internal/test/motions/readRig";

/**
 * The stock helicopter autorotates from 5 m to the ground: it touches down with
 * its skids on the floor, its rotor turning the asked way all the way, and the
 * hub stays on the mast.
 */
const HELICOPTER_INPUT = {
  noseAheadRatio: 0.16,
  shoulderBehindRatio: 0.07,
  cabinBackRatio: 0.06,
  skidAheadRatio: 0.03,
  finRatio: 0.05,
  floorRatio: 0.15,
  roofRatio: 0.64,
  boomRatio: 0.42,
  chinRatio: 0.15,
  noseTopRatio: 0.6,
  noseHalfRatio: 0.4,
  boomHalfRatio: 0.25,
  boomTaperRatio: 0.4,
  treadRatio: 1.7,
  hubRadius: 0.15,
  mastRadius: 0.07,
  skidRadius: 0.04,
  mainChord: 0.254,
  tailChord: 0.1,
  bladeThickness: 0.03,
  tailHubOffset: 0.12,
  finThickness: 0.05,
} as const;

test("the autorotation lands the stock helicopter archetype on its skids, turning its main rotor", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeHelicopter.create({ ...HELICOPTER_INPUT, location: here() }, 1));
  const plan: ReturnType<typeof playMovementRig> = playMovementRig(
    AutoMovieMotionRotorcraft.autorotate({
      model: model.reference,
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
    model,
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
  const hub: IAutoMovieRigidTransform | null = plan.frame("link", "mainRotor", 16);
  assert.ok(hub);
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const sites = compiler.model.product(model.declaration, { type: "affordances" });
  if (!sites.success) assert.fail(JSON.stringify(sites.errors));
  const drawn = sites.value.find(({ id }) => id === "mainRotor");
  assert.ok(drawn);
  assert.ok(
    Math.abs(hub.position.y - drawn.frame.translation.y) <= 1e-9 &&
      Math.abs(hub.position.x - touchdown.root.position.x) <= 1e-9,
    JSON.stringify(hub.position),
  );
});

/** A quadrotor of four rotors on arms of one metre, flown through waypoints. */
function quadrotor() {
  const xAxis: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const zAxis: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const spin = [
    { link: "rear" as const, position: { x: 0, y: 0, z: -1 }, spin: "clockwise" as const },
    { link: "right" as const, position: xAxis, spin: "counterclockwise" as const },
    { link: "front" as const, position: zAxis, spin: "clockwise" as const },
    { link: "left" as const, position: { x: -1, y: 0, z: 0 }, spin: "counterclockwise" as const },
  ];
  const entity = movementRig.entity("quadrotor", [
    movementRig.bone("base", null, STILL, { type: "fixed" }),
    ...spin.map(({ link, position }) =>
      movementRig.bone(link, "base", position, movementRig.continuous(UP)),
    ),
  ]);
  const model: IMovementModel = movementModel(entity);
  const fly = (waypoints: readonly AutoMovieMotionRotorcraft.IWaypoint[]) => playMovementRig(
    AutoMovieMotionRotorcraft.flight({
      model: model.reference,
      start: 0,
      course: {
        mass: 4,
        inertia: { x: 1, y: 1, z: 1 },
        tilt: 30,
        waypoints,
        rotors: spin.map(({ link, position, spin: direction }) => ({
          link,
          position,
          spin: direction,
          thrust: 10,
          moment: 1,
          speed: 2,
        })),
      },
    }),
    model,
  );
  return { fly, spin };
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A quadrotor follows its waypoints and turns all four blades. */
test("flight carries a quadrotor through its waypoints and turns every rotor", (): void => {
  const { fly, spin } = quadrotor();
  const climb: readonly AutoMovieMotionRotorcraft.IWaypoint[] = [
    { time: 0, position: { x: 0, y: 3, z: 0 }, velocity: STILL },
    { time: 1, position: { x: 0, y: 4, z: 0 } },
    { time: 2, position: { x: 0, y: 7, z: 0 }, velocity: { x: 0, y: 4, z: 0 } },
  ];
  const plan = fly(climb);
  for (const { time, position } of climb)
    assert.ok(readRig.meets(plan.pose(time).root.position, position, 0.005), `it misses its waypoint at ${time} s`);
  // Seen from above a clockwise blade turns negatively about +Y.
  for (const { link, spin: direction } of spin) {
    const turned: number = plan.pose(2).travels[link] ?? 0;
    assert.ok(direction === "clockwise" ? turned < -1 : turned > 1, `${link} turned ${turned}`);
  }
});

/** To move aside a quadrotor leans that way first and brakes by leaning back. */
test("flight leans a quadrotor toward a waypoint at its side and back to stop", (): void => {
  const aside = quadrotor().fly([
    { time: 0, position: { x: 0, y: 3, z: 0 }, velocity: STILL },
    { time: 2, position: { x: 2, y: 3, z: 0 }, velocity: STILL },
  ]);
  assert.ok(readRig.meets(aside.pose(2).root.position, { x: 2, y: 3, z: 0 }, 0.005), "it misses the waypoint");
  const up = (time: number): IAutoMovieVector3 => readRig.axis(aside, UP, time);
  assert.ok(up(0.3).x > 0.01 && up(1.7).x < -0.01, `${up(0.3).x}, ${up(1.7).x}`);
  for (const time of readRig.times(0, 2, 41))
    assert.ok(up(time).y >= Math.cos(30 * Math.PI / 180) - 1e-6, `it tilts past its limit at ${time} s`);
});

/** A deeper descent on another heading, its rotor turning the other way. */
test("the autorotation follows its own keys on any heading and refuses one that climbs", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeHelicopter.create({ ...HELICOPTER_INPUT, location: here() }, 1));
  const down = (middle: number) => AutoMovieMotionRotorcraft.autorotate({
    model: model.reference,
    rotor: "mainRotor",
    descent: {
      position: { x: 0, y: 40, z: 0 }, velocity: { x: 0, y: -8, z: 10 }, time: 0, heading: 0, pitch: 0, speed: 6, spin: "counterclockwise",
      keys: [
        { time: 4, position: { x: 0, y: middle, z: 38 }, velocity: { x: 0, y: -6, z: 8 }, pitch: -15, speed: 6 },
        { time: 6, position: { x: 0, y: 2, z: 46 }, velocity: { x: 0, y: -2, z: 3 }, pitch: -6, speed: 6 },
        { time: 7, position: { x: 0, y: 0, z: 48 }, velocity: { x: 0, y: -0.3, z: 0 }, pitch: 0, speed: 3 },
      ],
    },
  });
  const plan = playMovementRig(down(10), model);
  assert.ok(readRig.meets(plan.pose(4).root.position, { x: 0, y: 10, z: 38 }, 1e-6));
  assert.ok(readRig.meets(plan.pose(7).root.position, { x: 0, y: 0, z: 48 }, 1e-6));
  for (const time of readRig.times(0, 6.9, 40))
    assert.ok(plan.pose(time + 0.1).root.position.y < plan.pose(time).root.position.y + 1e-9, `it climbs at ${time} s`);
  assert.ok(Math.abs(readRig.yaw(plan, 7)) <= 1e-6, "it turns off its heading");
  assert.ok((plan.pose(7).travels.mainRotor ?? 0) > 360, `${plan.pose(7).travels.mainRotor}`);
  assert.equal(playMovement(down(60), model).success, false);
});
