import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";

import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionSpacecraft } from "./AutoMovieMotionSpacecraft";
import { type IMovementModel, movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { movementRig } from "../../../internal/test/motions/movementRig";
import { readRig } from "../../../internal/test/motions/readRig";

const craft: IMovementModel = movementModel(movementRig.entity("craft", [
  movementRig.bone("root", null, movementRig.ORIGIN.position, { type: "fixed" }),
]));

/** Metres a craft covers in a hundredth of a second up to a film second, per second. */
const velocity = (plan: IAutoMovieMotionEntityPlan, time: number): IAutoMovieVector3 =>
  AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.subtract(plan.pose(time).root.position, plan.pose(time - 0.01).root.position), 100,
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
      model: craft.reference,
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
    craft,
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
  let turned: number = 0;
  for (let t: number = 1; t < 10; t += 0.1) {
    const step: number = degrees(plan.pose(t).root.rotation, plan.pose(t + 0.1).root.rotation);
    assert.ok(step <= 30 * 0.1 + 1e-6, `it turns ${step * 10} degrees a second at ${t} s`);
    turned += step;
  }
  assert.ok(Math.abs(turned - 90) <= 1e-3, `it takes ${turned} degrees for a quarter turn`);
});

/** A powered landing reaches its pad at the authored touchdown. */
test("a powered landing sets the craft on its pad at touchdown", (): void => {
  const pad: IAutoMovieVector3 = { x: 5, y: 0, z: 0 };
  const land = (maximum: number) => AutoMovieMotionSpacecraft.land({
    model: craft.reference,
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
      maximum,
      tilt: 45,
      gravity: 9.81,
    },
  });
  const plan = playMovementRig(land(30), craft);
  assert.ok(AutoMovieGeometryVector3.distance(velocity(plan, 20), { x: 0, y: -1, z: 0 }) <= 0.05, "it does not sink at 1 m/s");
  for (const time of readRig.times(0, 20, 81))
    assert.ok(readRig.axis(plan, { x: 0, y: 1, z: 0 }, time).y >= Math.cos(Math.PI / 4) - 1e-6, `it tilts too far at ${time} s`);
  // An engine weaker than gravity cannot brake the fall.
  assert.equal(playMovement(land(9), craft).success, false);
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
      model: craft.reference,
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
    craft,
  );
  const first: IAutoMovieVector3 = plan.pose(0).root.position;
  const later: IAutoMovieVector3 = plan.pose(4).root.position;
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(first) - 20) <= 1e-6, `${AutoMovieGeometryVector3.length(first)}`);
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(later) - 20) <= 1e-6, `${AutoMovieGeometryVector3.length(later)}`);
  assert.ok(AutoMovieGeometryVector3.distance(first, later) > 1);
  // An ellipse of eccentricity one half swings from 10 m out to 30 m in half
  // its period, and an upright orbit leaves the level plane.
  const ellipse = playMovementRig(AutoMovieMotionSpacecraft.orbit({
    model: craft.reference,
    course: {
      epoch: 0,
      mu: 160,
      elements: { semiMajor: 20, eccentricity: 0.5, inclination: 90, node: 0, periapsis: 90, anomaly: 0 },
    },
  }), craft);
  const half: number = Math.PI * Math.sqrt(20 ** 3 / 160);
  const radius = (time: number): number => AutoMovieGeometryVector3.length(ellipse.pose(time).root.position);
  assert.ok(Math.abs(radius(0) - 10) <= 1e-6 && Math.abs(radius(half) - 30) <= 1e-3, `${radius(0)}, ${radius(half)}`);
  assert.ok(readRig.times(0, half, 21).some((time) => Math.abs(ellipse.pose(time).root.position.y) > 5));
  assert.ok(readRig.times(0, half, 21).every((time) => Math.abs(plan.pose(time).root.position.y) <= 1e-6));
});

/** An orbit entered from a position and velocity follows the same circle. */
test("orbitFromState derives the coast from the authored entry state", (): void => {
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSpacecraft.orbitFromState({
      model: craft.reference,
      epoch: 0,
      mu: 160,
      state: {
        position: { x: 0, y: 0, z: 20 },
        velocity: { x: Math.sqrt(160 / 20), y: 0, z: 0 },
      },
    }),
    craft,
  );
  assert.ok(AutoMovieGeometryVector3.distance(plan.pose(0).root.position, { x: 0, y: 0, z: 20 }) <= 1e-6);
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(plan.pose(5).root.position) - 20) <= 1e-6);
  // A quarter of the period later it has gone the way it was sent.
  const quarter: number = Math.PI / 2 * Math.sqrt(20 ** 3 / 160);
  assert.ok(AutoMovieGeometryVector3.distance(plan.pose(quarter).root.position, { x: 20, y: 0, z: 0 }) <= 1e-3);
});

/** A staged launch lifts the craft off its pad and pitches it over on the heading. */
test("launch climbs from the pad through its staged thrust", (): void => {
  const pad: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const plan = playMovementRig(
    AutoMovieMotionSpacecraft.launch({
      model: craft.reference,
      course: {
        pad,
        start: 0.25,
        // At 980.665 m/s of exhaust the propellant lasts 19.6 s.
        stages: [{ dry: 1000, propellant: 400, thrust: 20000, impulse: 100 }],
        payload: 20,
        heading: 90,
        pitchTime: 1,
        pitch: 15,
      },
    }),
    craft,
  );
  assert.ok(AutoMovieGeometryVector3.distance(plan.pose(0.25).root.position, pad) <= 1e-6);
  assert.ok(plan.pose(3).root.position.y > 0.1);
  const up = (time: number): IAutoMovieVector3 => readRig.axis(plan, { x: 0, y: 1, z: 0 }, time);
  assert.ok(up(1.2).y > 1 - 1e-9, "it leans before its pitch-over");
  // Heading 90 is +X. From 1.25 s it is commanded over by one degree a second,
  // up to the kick of 15 degrees. Gravity bends its way over faster than its
  // thrust, and once its velocity leans further than the command it follows that.
  const { x, y } = velocity(plan, 4);
  const lean = Math.max(2.75 * Math.PI / 180, Math.atan2(x, y));
  assert.ok(Math.abs(up(4).x - Math.sin(lean)) <= 1e-3 && Math.abs(up(4).z) <= 1e-6, `(${up(4).x}, ${up(4).z}) on a way ${lean} rad over`);
  assert.ok(up(17).x >= Math.sin(15 * Math.PI / 180) - 1e-6 && Math.abs(up(17).z) <= 1e-6, `(${up(17).x}, ${up(17).z})`);
  assert.ok(plan.pose(4).root.position.x > 0.05 && Math.abs(plan.pose(4).root.position.z) <= 1e-6);
});

/** A docking approach closes onto the port and touches it at the authored instant. */
test("dock reaches the port at contact along the approach axis", (): void => {
  const port: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const plan: IAutoMovieMotionEntityPlan = playMovementRig(
    AutoMovieMotionSpacecraft.dock({
      model: craft.reference,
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
    craft,
  );
  assert.ok(AutoMovieGeometryVector3.distance(plan.pose(12).root.position, port) <= 1e-4);
  assert.ok(AutoMovieGeometryVector3.distance(plan.pose(5).root.position, { x: 0, y: 0, z: -5 }) <= 0.005, "it misses the corridor");
  for (const time of readRig.times(5, 12, 29)) {
    const { x, y } = plan.pose(time).root.position;
    assert.ok(Math.hypot(x, y) <= 0.02, `it leaves the approach axis at ${time} s`);
  }
  assert.ok(AutoMovieGeometryVector3.distance(velocity(plan, 12), { x: 0, y: 0, z: 0.25 }) <= 0.01, "it does not close at 0.25 m/s");
});
