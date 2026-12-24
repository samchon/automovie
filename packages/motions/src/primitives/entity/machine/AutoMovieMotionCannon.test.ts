import {
  AutoMovieArchetypeCannon,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";

import type { IAutoMovieMotionEntityPlan, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionCannon } from "./AutoMovieMotionCannon";
import {
  type IMovementModel,
  movementModel,
  playMovement,
  playMovementRig,
} from "../../../internal/test/motions/entity/playMovement";

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** The 6-pdr's round shot, kilograms (1861 Ordnance Manual, a 6 lb ball). */
const SHOT_MASS: number = 6 * 0.45359237;

const RIGID: number = AutoMovieGeometryFilmToleranceOperations.FILM_RIGID;
const gun: IMovementModel = movementModel(
  AutoMovieArchetypeCannon.create({
    location: here(),
    kind: "fieldGun",
    id: "gun",
    recoil: 1.6,
  }),
);
const ball: IMovementModel = movementModel(
  AutoMovieArchetypeSphericalBall.create({
    location: here(),
    kind: "football",
    grip: "power",
  }, 1),
);

describe("AutoMovieMotionCannon", () => {
  test("one plan schedules the return relative to the measured recoil end", () => {
    for (const mass of [900, 1800]) {
      const plan = playMovementRig(AutoMovieMotionCannon.recoil({
        model: gun.reference,
        placement: ORIGIN,
        recoil: { link: "recoil", start: 0.2, travel: 0.8, mass, shot: { mass: SHOT_MASS, speed: 400 } },
        runUp: { after: "recoilEnd", start: 0.5, end: 2.5 },
      }), gun);
      const time = (name: string): number => plan.instants.find((row) => row.name === name)!.time;
      assert.equal(time("runUpStart"), time("recoilEnd") + 0.5);
      assert.equal(time("inBattery"), time("recoilEnd") + 2.5);
    }
  });

  test("recoil runs the carriage back its travel from the shot's momentum, braked evenly so a carriage twice as heavy takes twice as long, holds the laid elevation and runs up to battery", (): void => {
    const recoiled = (travel: number, mass: number, elevation: number, runUp: { start: number; end: number } = { start: 4, end: 5 }) =>
      AutoMovieMotionCannon.recoil({
        model: gun.reference,
        placement: ORIGIN,
        recoil: { link: "recoil", start: 0.2, travel, mass, shot: { mass: SHOT_MASS, speed: AutoMovieMotionCannon.MUZZLE_VELOCITIES.fieldGun } },
        elevation: { link: "elevation", value: elevation },
        runUp,
      });
    const fired = (travel: number, mass: number, elevation: number) => playMovementRig(recoiled(travel, mass, elevation), gun);
    // A run-up authored before the heavier carriage has stopped moves the slide twice at once.
    const early = playMovement(recoiled(0.8, 1800, 0, { start: 2, end: 3 }), gun);
    const read = (plan: IAutoMovieMotionEntityPlan) => {
      const at = (name: string): number => plan.instants.find((instant) => instant.name === name)!.time;
      const travel = (t: number): number => plan.pose(t).travels["recoil"] ?? 0;
      const fire = at("fire");
      const stopped = at("recoilEnd");
      return {
        fire,
        stopped,
        battery: Math.abs(travel(fire)) <= RIGID,
        back: travel(stopped),
        held: Math.abs(travel((stopped + at("runUpStart")) / 2) - travel(stopped)) <= RIGID,
        returned: Math.abs(travel(at("inBattery"))) <= RIGID,
        runUp: [at("runUpStart"), at("inBattery")],
        elevation: [fire, stopped, at("inBattery")].map((t) => plan.pose(t).travels["elevation"]),
        standing: [fire, stopped].every((t) => distance(plan.pose(t).root.position, ORIGIN.position) <= RIGID),
      };
    };
    const light = read(fired(0.8, 900, 0));
    const heavy = read(fired(0.8, 1800, 5));
    const short = read(fired(0.5, 900, 0));
    assert.deepEqual(
      {
        light: { ...light, back: Math.abs(light.back - 0.8) <= RIGID, fire: undefined, stopped: undefined },
        heavy: { ...heavy, back: Math.abs(heavy.back - 0.8) <= RIGID, fire: undefined, stopped: undefined },
        short: { ...short, back: Math.abs(short.back - 0.5) <= RIGID, fire: undefined, stopped: undefined },
        // Braked evenly from v = m u / M over the travel: the time is 2 travel M / (m u).
        doubled: Math.abs((heavy.stopped - heavy.fire) / (light.stopped - light.fire) - 2) <= 1e-6,
        shorter: Math.abs((short.stopped - short.fire) / (light.stopped - light.fire) - 0.5 / 0.8) <= 1e-6,
        early: early.success ? "played" : { kind: early.errors[0]!.kind, path: "path" in early.errors[0]! ? early.errors[0]!.path : undefined },
      },
      {
        light: { fire: undefined, stopped: undefined, battery: true, back: true, held: true, returned: true, runUp: [4, 5], elevation: [0, 0, 0], standing: true },
        heavy: { fire: undefined, stopped: undefined, battery: true, back: true, held: true, returned: true, runUp: [4, 5], elevation: [5, 5, 5], standing: true },
        short: { fire: undefined, stopped: undefined, battery: true, back: true, held: true, returned: true, runUp: [4, 5], elevation: [0, 0, 0], standing: true },
        doubled: true,
        shorter: true,
        early: { kind: "temporal", path: "movement.travels[2]" },
      },
    );
  });

  test("shot leaves the muzzle at its speed as the gun fires, a faster shot farther, and bounds over the ground without passing below it", (): void => {
    const flown = (speed: number) => {
      const movement = AutoMovieMotionCannon.shot({
        model: ball.reference,
        site: "muzzle",
        at: "fire",
        gyration: 2 / 5,
        gun: AutoMovieMotionCannon.recoil({
          model: gun.reference,
          placement: ORIGIN,
          recoil: { link: "recoil", start: 0.2, travel: 0.8, mass: 900, shot: { mass: SHOT_MASS, speed } },
        }),
        speed,
        calibre: CALIBRE,
        ground: { height: 0, restitution: 0.2, friction: 0.5 },
        end: 3,
      });
      const moved = playMovement(movement, gun, ball);
      if (!moved.success) return JSON.stringify(moved.errors);
      const plan = moved.value.bodies.at(-1)!;
      const centre = (t: number) => plan.pose(t).root.position;
      // 0.05 s after the shot leaves at 0.2 s it has fallen g t^2 / 2 at most.
      const flight = distance(centre(0.2), centre(0.25));
      return {
        speed: Math.abs(flight - speed * 0.05) <= 9.80665 * 0.05 * 0.05 / 2 + RIGID,
        above: Array.from({ length: 281 }, (_, i) => 0.2 + i / 100).every((t) => centre(t).y >= CALIBRE / 2 - RIGID),
        flight,
      };
    };
    const field = flown(AutoMovieMotionCannon.MUZZLE_VELOCITIES.fieldGun);
    const naval = flown(AutoMovieMotionCannon.MUZZLE_VELOCITIES.navalGun);
    assert.deepEqual(
      typeof field === "string" || typeof naval === "string"
        ? [field, naval]
        : { field: { speed: field.speed, above: field.above }, naval: { speed: naval.speed, above: naval.above }, farther: naval.flight > field.flight },
      { field: { speed: true, above: true }, naval: { speed: true, above: true }, farther: true },
    );
  });

  test("shot keeps above ground that slopes, and lies on it at last", (): void => {
    const normal = { x: 0, y: Math.cos(Math.PI / 36), z: -Math.sin(Math.PI / 36) };
    const moved = playMovement(AutoMovieMotionCannon.shot({
      model: ball.reference, site: "muzzle", at: "fire", gyration: 2 / 5,
      gun: AutoMovieMotionCannon.recoil({
        model: gun.reference, placement: ORIGIN,
        recoil: { link: "recoil", start: 0.2, travel: 0.8, mass: 900, shot: { mass: SHOT_MASS, speed: 60 } },
      }),
      speed: 60, calibre: CALIBRE,
      // The ground rises by 5 degrees along the line of fire.
      ground: { point: ORIGIN.position, normal, restitution: 0.2, friction: 0.5 },
      end: 8,
    }), gun, ball);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    const shot = moved.value.bodies.at(-1)!;
    const over = (time: number): number => {
      const { y, z } = shot.pose(time).root.position;
      return y * normal.y + z * normal.z - CALIBRE / 2;
    };
    const heights: readonly number[] = Array.from({ length: 77 }, (_, i) => over(0.3 + i / 10));
    assert.ok(Math.min(...heights) >= -RIGID, `it passes ${-Math.min(...heights)} m below the ground`);
    assert.ok(Math.abs(over(8)) <= RIGID, "it does not come to lie on the ground");
  });
});

/** The 6-pdr's bore, metres: 3.67 in (1861 Ordnance Manual). */
const CALIBRE: number = 3.67 * 0.0254;

function distance(
  a: IAutoMovieRigidTransform["position"],
  b: IAutoMovieRigidTransform["position"],
): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}
