import { AutoMovieArchetypeAircraft } from "@automovie/archetypes";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionAircraft } from "./AutoMovieMotionAircraft";
import { type IMovementModel, movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { readRig } from "../../../internal/test/motions/readRig";

/**
 * The stock aircraft takes off: it rolls on the runway until rotation, then
 * lifts clear of it. The instants come in order, and with no propeller named
 * nothing but the body moves. The run follows the POH: a 172S lifts off about
 * 960 ft from brake release, near 1.3 m/s^2 to a 55 KIAS rotation.
 */
const AIRCRAFT_INPUT = {
  spinnerAheadRatio: 0.3,
  firewallAheadRatio: 0.18,
  wingLeadAheadRatio: 0.1,
  fuselageBottomRatio: 0.25,
  roofRatio: 0.72,
  tailBottomRatio: 0.42,
  tailTopRatio: 0.53,
  fuselageWidthRatio: 0.1,
  tailHalfWidthRatio: 0.15,
  cowlHalfWidthRatio: 0.55,
  cowlHalfHeight: 0.25,
  wingThicknessRatio: 0.12,
  strutChordRatio: 0.3,
  strutRootRatio: 0.2,
  strutReachRatio: 0.55,
  strutRadius: 0.04,
  tailplaneSpanRatio: 0.42,
  tailplaneChordRatio: 0.13,
  tailplaneThicknessRatio: 0.08,
  finRootRatio: 0.17,
  finTipRatio: 0.07,
  finThickness: 0.08,
  trackRatio: 0.23,
  mainTyreRadius: 0.22,
  noseTyreRadius: 0.18,
  tyreWidth: 0.15,
  gearLegRadius: 0.03,
  spinnerRadius: 0.17,
  bladeChord: 0.12,
  bladeThickness: 0.03,
} as const;

test("the flight takes the stock aircraft archetype off the runway", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeAircraft.create({ ...AIRCRAFT_INPUT, location: here() }, 1));
  const plan = playMovementRig(
    AutoMovieMotionAircraft.flight({
      model: model.reference,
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
    }),
    model,
  );
  assert.deepEqual(
    plan.instants.map(({ name }) => name),
    ["leg1Start", "rotate", "liftoff"],
  );
  const rotate: number = plan.instants[1]!.time;
  const rolling: IAutoMovieMotionPose<string> = plan.pose(rotate - 1);
  assert.ok(
    Math.abs(rolling.root.position.y) <= 1e-9,
    `${rolling.root.position.y}`,
  );
  const speed = (time: number): number => {
    const [from, to] = [plan.pose(time - 0.01).root.position, plan.pose(time).root.position];
    return Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) / 0.01;
  };
  assert.ok(Math.abs(speed(rotate) - 28) <= 0.1, `it rotates at ${speed(rotate)} m/s`);
  assert.ok(Math.abs(speed(plan.end) - 32) <= 0.1, `it climbs away at ${speed(plan.end)} m/s`);
  assert.ok(Math.abs(readRig.pitch(plan, plan.instants[2]!.time) - 8) <= 0.1, "its nose is not raised to 8 degrees");
  assert.ok(Math.abs(plan.pose(plan.end).root.position.y - 15) <= 0.005);
  // The path climbs at 10 degrees.
  const [below, above] = [plan.pose(plan.end - 0.1).root.position, plan.pose(plan.end).root.position];
  assert.ok(Math.abs(Math.atan2(above.y - below.y, above.z - below.z) * 180 / Math.PI - 10) <= 0.1);
  assert.deepEqual(plan.pose(plan.end).travels, {});
});

/** A powered aircraft flies its timed trajectory at cruise power and banks in the turn. */
test("along carries the aircraft along its trajectory at cruise propeller speed", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeAircraft.create({ ...AIRCRAFT_INPUT, location: here() }, 1));
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: -10, heading: 0 },
    time: 0,
    cruise: 8,
    startSpeed: 8,
    endSpeed: 8,
    legs: [{ kind: "turn", radius: 16, angle: 65 }],
  };
  const along = (bank: number) => AutoMovieMotionAircraft.along({
    model: model.reference,
    propeller: {
      link: "propeller",
      unit: "rpm",
      keys: [{ at: "start", rate: 1200 }],
    },
    trajectory,
    bank,
  });
  const plan = playMovementRig(along(30), model);
  const start: IAutoMovieVector3 = plan.pose(0).root.position;
  const later: IAutoMovieVector3 = plan.pose(2).root.position;
  assert.ok(Math.hypot(later.x - start.x, later.z - start.z) > 10);
  // 1200 turns a minute are 7200 degrees a second.
  assert.ok(Math.abs(Math.abs(plan.pose(2).travels.propeller ?? 0) - 14400) <= 1);
  assert.ok(Math.abs(Math.abs(readRig.yaw(plan, plan.end)) - 65) <= 0.1, "it does not turn by 65 degrees");
  // A level turn of 16 m at 8 m/s balances at atan(v² / rg), leaning inward.
  const up: IAutoMovieVector3 = readRig.axis(plan, { x: 0, y: 1, z: 0 }, 1.1);
  const lean: number = Math.acos(up.y) * 180 / Math.PI;
  assert.ok(Math.abs(lean - Math.atan(64 / (16 * 9.80665)) * 180 / Math.PI) <= 0.1, `it banks ${lean} degrees`);
  const [from, to] = [readRig.axis(plan, { x: 0, y: 0, z: 1 }, 1), readRig.axis(plan, { x: 0, y: 0, z: 1 }, 1.2)];
  assert.ok(up.x * (to.x - from.x) + up.z * (to.z - from.z) > 0, "it banks out of the turn");
  // A turn that needs more bank than allowed is refused.
  assert.equal(playMovement(along(15), model).success, false);
});

/** Another course: the aircraft is in the air already, heads elsewhere and climbs or sinks. */
test("the flight follows other legs and refuses a negative acceleration", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeAircraft.create({ ...AIRCRAFT_INPUT, location: here() }, 1));
  const fly = (acceleration: number, angle: number) => AutoMovieMotionAircraft.flight({
    model: model.reference,
    course: {
      start: { position: { x: 5, y: 300, z: -20 }, heading: 90, climb: 0, speed: 50, time: 1 },
      acceleration, deceleration: 1, legs: [{ type: "climb", length: 400, angle, speed: 45 }],
    },
  });
  for (const angle of [-4, 3]) {
    const plan = playMovementRig(fly(1, angle), model);
    const [from, to] = [plan.pose(1).root.position, plan.pose(plan.end).root.position];
    // Heading 90 is +X.
    assert.ok(to.x - from.x > 380 && Math.abs(to.z - from.z) <= 1e-6, `it goes by (${to.x - from.x}, ${to.z - from.z})`);
    assert.ok((to.y - from.y) * angle > 0, `it ends ${to.y - from.y} m higher on a path of ${angle} degrees`);
    const before: IAutoMovieVector3 = plan.pose(plan.end - 0.1).root.position;
    const last: number = Math.atan2(to.y - before.y, to.x - before.x) * 180 / Math.PI;
    assert.ok(Math.abs(last - angle) <= 0.1, `it ends on ${last} degrees`);
  }
  assert.equal(playMovement(fly(-1, 3), model).success, false);
});
