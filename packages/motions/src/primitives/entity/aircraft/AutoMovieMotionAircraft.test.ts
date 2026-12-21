import { AutoMovieArchetypeAircraft } from "@automovie/archetypes";
import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionAircraft } from "./AutoMovieMotionAircraft";
import { type IMovementModel, movementModel, playMovementRig } from "../../../internal/test/motions/entity/playMovement";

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
  const model: IMovementModel = movementModel(AutoMovieArchetypeAircraft.create({ ...AIRCRAFT_INPUT, location: { file: "packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts", line: 21, column: 47 } }, 1));
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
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
  assert.ok(plan.pose(plan.end).root.position.y > 10);
  assert.deepEqual(plan.pose(plan.end).travels, {});
});

/** A powered aircraft flies its timed trajectory at cruise power and banks in the turn. */
test("along carries the aircraft along its trajectory at cruise propeller speed", (): void => {
  const model: IMovementModel = movementModel(AutoMovieArchetypeAircraft.create({ ...AIRCRAFT_INPUT, location: { file: "packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts", line: 66, column: 47 } }, 1));
  const trajectory: IAutoMovieMotionTrajectory.ITrajectory = {
    start: { x: 0, z: -10, heading: 0 },
    time: 0,
    cruise: 8,
    startSpeed: 8,
    endSpeed: 8,
    legs: [{ kind: "turn", radius: 16, angle: 65 }],
  };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionAircraft.along({
      model: model.reference,
      propeller: {
        link: "propeller",
        unit: "rpm",
        keys: [{ at: "start", rate: 1200 }],
      },
      trajectory,
      bank: 30,
    }),
    model,
  );
  const start: IAutoMovieVector3 = plan.pose(0).root.position;
  const later: IAutoMovieVector3 = plan.pose(2).root.position;
  assert.ok(Math.hypot(later.x - start.x, later.z - start.z) > 10);
  assert.ok(Math.abs(plan.pose(2).travels.propeller ?? 0) > 1);
});
