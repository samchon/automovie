import { AutoMovieCoreEntity } from "@automovie/core";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";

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
  const to: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({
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
      AutoMovieGeometryVector3.distance(plan.pose(time).root.position, position) <=
        1e-9,
      `the craft leaves its position at ${time} s`,
    );
  const degrees = (a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number =>
    (AutoMovieGeometryQuaternion.angle(a, b) * 180) / Math.PI;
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
    AutoMovieGeometryVector3.distance(landed, pad) <= 1e-6,
    `the craft touches down ${AutoMovieGeometryVector3.distance(landed, pad)} m off the pad`,
  );
});

/** An orbital coast from elements keeps its radius about the central body and advances. */
test("orbit coasts on authored elements at their radial distance", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSpacecraft.orbit({
      entity: craft(),
      course: {
        epoch: 0,
        mu: 160,
        elements: {
          semiMajor: 20,
          eccentricity: 0,
          inclination: 0,
          node: 0,
          periapsis: 0,
          anomaly: 0,
        },
      },
    }),
  );
  const first: IAutoMovieVector3 = plan.pose(0).root.position;
  const later: IAutoMovieVector3 = plan.pose(4).root.position;
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(first) - 20) <= 1e-6, `${AutoMovieGeometryVector3.length(first)}`);
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(later) - 20) <= 1e-6, `${AutoMovieGeometryVector3.length(later)}`);
  assert.ok(AutoMovieGeometryVector3.distance(first, later) > 1);
});

/** An orbit entered from a position and velocity follows the same circle. */
test("orbitFromState derives the coast from the authored entry state", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSpacecraft.orbitFromState({
      entity: craft(),
      epoch: 0,
      mu: 160,
      state: {
        position: { x: 0, y: 0, z: 20 },
        velocity: { x: Math.sqrt(160 / 20), y: 0, z: 0 },
      },
    }),
  );
  assert.ok(AutoMovieGeometryVector3.distance(plan.pose(0).root.position, { x: 0, y: 0, z: 20 }) <= 1e-6);
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(plan.pose(5).root.position) - 20) <= 1e-6);
});

/** A staged launch lifts the craft off its pad and pitches it over on the heading. */
test("launch climbs from the pad through its staged thrust", (): void => {
  const pad: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSpacecraft.launch({
      entity: craft(),
      course: {
        pad,
        start: 0.25,
        stages: [{ dry: 1000, propellant: 100, thrust: 20000, impulse: 100 }],
        payload: 20,
        heading: 90,
        pitchTime: 1,
        pitch: 15,
      },
    }),
  );
  assert.ok(AutoMovieGeometryVector3.distance(plan.pose(0.25).root.position, pad) <= 1e-6);
  assert.ok(plan.pose(3).root.position.y > 0.1);
});

/** A docking approach closes onto the port and touches it at the authored instant. */
test("dock reaches the port at contact along the approach axis", (): void => {
  const port: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSpacecraft.dock({
      entity: craft(),
      course: {
        rate: 0.001,
        from: { position: { x: 2, y: 0, z: -14 }, velocity: { x: 0, y: 0, z: 0 } },
        port,
        axis: { x: 0, y: 0, z: -1 },
        corridor: 5,
        contact: 0.25,
        start: 0,
        corridorTime: 5,
        end: 12,
      },
    }),
  );
  assert.ok(AutoMovieGeometryVector3.distance(plan.pose(12).root.position, port) <= 1e-4);
});
