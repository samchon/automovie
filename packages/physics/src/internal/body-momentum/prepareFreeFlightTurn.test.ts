import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import { assert, test } from "vitest";

import type { IFreeFlightInertiaSample } from "./IFreeFlightInertiaSample";
import type { IFreeFlightTurnProps } from "./IFreeFlightTurnProps";
import { prepareFreeFlightTurn } from "./prepareFreeFlightTurn";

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

function momentum(
  shape: (second: number) => Vector,
  record: { time: number; q: ReturnType<typeof Q.identity>; spin: Vector },
): Vector {
  const inertia: Vector = shape(record.time);
  const own: Vector = Q.rotateVector(Q.inverse(record.q), record.spin);
  return Q.rotateVector(record.q, {
    x: own.x * inertia.x, y: own.y * inertia.y, z: own.z * inertia.z,
  });
}

test("one constant momentum turns a tucking body through whole somersaults", () => {
  // The body turns three times as fast while it is tucked.
  const shape = (second: number): Vector =>
    second < 0.2 || second > 0.6 ? { x: 12, y: 2, z: 12 } : { x: 4, y: 3, z: 4 };
  const records = prepareFreeFlightTurn({
    knots: [0, 0.2, 0.6, 0.8],
    shape: (second) => body(shape(second)),
    turn: { type: "count", axis: "transverse", somersaults: 2, twists: 0 },
  });
  assert(records !== null);
  assert.isBelow(Q.angle(records.at(-1)!.q, Q.identity()), 1e-3);
  const held: Vector = momentum(shape, records[0]!);
  assert.closeTo(held.x, (4 * Math.PI) / (0.4 / 12 + 0.4 / 4), 1);
  for (const record of records)
    assert.isBelow(V.distance(momentum(shape, record), held), 1e-2 * V.length(held));
});

test("a twist joins the somersault by a tilt that comes back to nothing", () => {
  const inertia: Vector = { x: 12, y: 1.5, z: 12.5 };
  const records = prepareFreeFlightTurn({
    knots: [0, 0.9],
    shape: () => body(inertia),
    turn: { type: "count", axis: "transverse", somersaults: 1, twists: 1 },
  });
  assert(records !== null);
  assert.isBelow(Q.angle(records.at(-1)!.q, Q.identity()), 1e-3);
  assert.isAbove(Math.max(...records.map(({ q }) =>
    Math.abs(Q.rotateVector(q, { x: 0, y: 1, z: 0 }).x))), 0.05);
});

test("limbs that swing without momentum turn the trunk against them and back", () => {
  // The legs rise and come down again: their momentum about the centre.
  const relative = (second: number): Vector =>
    ({ x: -8 * Math.sin((2 * Math.PI * second) / 0.6), y: 0, z: 0 });
  const records = prepareFreeFlightTurn({
    knots: [0, 0.6],
    shape: (second) => body({ x: 10, y: 1.5, z: 10 }, relative(second)),
    turn: { type: "attitude", rotation: Q.identity() },
  });
  assert(records !== null);
  const middle = records[Math.floor(records.length / 2)]!;
  // The integral of 0.8 sin over half the flight, in radians.
  assert.closeTo(Q.angle(middle.q, Q.identity()), (0.8 * 0.6) / Math.PI, 1e-3);
  assert.isBelow(Q.angle(records.at(-1)!.q, Q.identity()), 1e-3);
});

test("every attitude is reached, the near side turn of a half turn included", () => {
  const targets: IFreeFlightTurnProps["turn"][] = [
    Q.multiply(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(160), Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180)),
    Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
    Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(180),
  ].map((rotation) => ({ type: "attitude", rotation }));
  for (const turn of targets) {
    assert(turn.type === "attitude");
    const records = prepareFreeFlightTurn({
      knots: [1, 1.5], shape: () => body({ x: 12, y: 2.5, z: 13 }), turn,
    });
    assert(records !== null);
    assert.isBelow(Q.angle(records.at(-1)!.q, turn.rotation), 1e-3);
    // No instant turns faster than a body that has to correct itself would.
    const speed: number = Math.max(...records.map(({ spin }) => V.length(spin)));
    assert.isBelow(speed * 0.5, 4 * Math.PI);
    assert.isAbove(speed * 0.5, 80 * Q.DEG2RAD);
  }
});

test("the attitudes between the records lie on the curve drawn through them", () => {
  // The free turn of an unequal body has no closed form, so a far finer flight judges it.
  const props = (knots: readonly number[]): IFreeFlightTurnProps => ({
    knots, shape: () => body({ x: 12, y: 1.5, z: 12.5 }),
    turn: { type: "count", axis: "transverse", somersaults: 1, twists: 2 },
  });
  const records = prepareFreeFlightTurn(props([0, 0.9]));
  const finer = prepareFreeFlightTurn(props(Array.from({ length: 65 }, (_, i) => (0.9 * i) / 64)));
  assert(records !== null && finer !== null);
  for (const { time, q } of records) {
    const same = finer.find((record) => Math.abs(record.time - time) < 1e-9);
    if (same) assert.isBelow(Q.angle(q, same.q), degrees * Q.DEG2RAD, `${time} s, ${records.length} and ${finer.length} records`);
  }
});

test("a turn is refused where the body has no inertia to take it", () => {
  assert.isNull(prepareFreeFlightTurn({
    knots: [0, 0.5],
    shape: () => ({ ...body({ x: 1, y: 1, z: 1 }), solve: () => zero }),
    turn: { type: "count", axis: "transverse", somersaults: 1, twists: 0 },
  }));
});
