import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { assert, test } from "vitest";

import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";
import { prepareFreeFlightSpin } from "./prepareFreeFlightSpin";

const zero: Vector = { x: 0, y: 0, z: 0 };
const degrees: number = Tolerance.FILM_REFINEMENT_ANGLE;

function body(inertia: Vector, relative: Vector = zero): IFreeFlightInertiaSample {
  return {
    centre: { x: 0, y: 1, z: 0 },
    relative,
    velocity: zero,
    solve: (L) => ({ x: L.x / inertia.x, y: L.y / inertia.y, z: L.z / inertia.z }),
  };
}

test("a rigid body goes on turning about a principal axis at the speed it left with", () => {
  const spin: Vector = { x: -4, y: 0, z: 0 };
  const records = prepareFreeFlightSpin({ knots: [1, 1.75], shape: () => body({ x: 12, y: 1.5, z: 13 }), spin });
  assert(records !== null);
  for (const { time, q, spin: turning } of records) {
    assert.isBelow(Q.angle(q, Q.fromAxisAngleVector(V.scale(spin, time - 1))), degrees * Q.DEG2RAD);
    assert.isBelow(V.distance(turning, spin), 1e-6);
  }
});

test("a body that tucks turns faster by the ratio of its inertias", () => {
  // The straight body keeps 48 kg m^2/s, which turns a tucked one at 12 rad/s.
  const shape = (second: number): number => second < 0.25 ? 12 : second > 0.5 ? 4 : 12 - 32 * (second - 0.25);
  const records = prepareFreeFlightSpin({
    knots: [0, 0.25, 0.5, 0.75], shape: (second) => body({ x: shape(second), y: 1.5, z: 13 }), spin: { x: 4, y: 0, z: 0 },
  });
  assert(records !== null);
  assert.closeTo(records.at(-1)!.spin.x, 12, 1e-9);
  // Between them the turn is the integral of 48 / I, 1.5 ln 3.
  const turned: number = 4 * 0.25 + 1.5 * Math.log(3) + 12 * 0.25;
  assert.isBelow(Q.angle(records.at(-1)!.q, Q.fromAxisAngleVector({ x: turned, y: 0, z: 0 })), 2 * degrees * Q.DEG2RAD);
});

test("the momentum of an unequal body stays where it was while the body wobbles", () => {
  const inertia: Vector = { x: 12, y: 1.5, z: 12.5 };
  const spin: Vector = { x: 5, y: 1, z: 0.5 };
  const records = prepareFreeFlightSpin({ knots: [0, 0.8], shape: () => body(inertia), spin });
  assert(records !== null);
  const held: Vector = { x: 60, y: 1.5, z: 6.25 };
  for (const record of records) {
    const own: Vector = Q.rotateVector(Q.inverse(record.q), record.spin);
    const momentum: Vector = Q.rotateVector(record.q, {
      x: own.x * inertia.x, y: own.y * inertia.y, z: own.z * inertia.z,
    });
    assert.isBelow(V.distance(momentum, held), 1e-9 * V.length(held));
  }
  assert.isAbove(Q.angle(records.at(-1)!.q, Q.fromAxisAngleVector(V.scale(spin, 0.8))), 0.1);
});

test("a body that leaves at rest stays at rest, and one without inertia is refused", () => {
  const still = prepareFreeFlightSpin({ knots: [0, 1], shape: () => body({ x: 12, y: 1.5, z: 13 }), spin: zero });
  assert(still !== null);
  assert.equal(Q.angle(still.at(-1)!.q, Q.identity()), 0);
  assert.isNull(prepareFreeFlightSpin({
    knots: [0, 1], shape: () => ({ ...body({ x: 1, y: 1, z: 1 }), solve: () => zero }), spin: { x: 1, y: 0, z: 0 },
  }));
});
