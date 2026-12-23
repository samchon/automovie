import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsClearancePreparing } from "./AutoMoviePhysicsClearancePreparing";
import { AutoMoviePhysicsClearanceReading } from "./AutoMoviePhysicsClearanceReading";

describe("The distance of solids at one pose", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const ball = (radius: number): AutoMoviePhysicsClearancePreparing.ILink => ({
    parent: -1, line: null,
    solids: [{ kind: "sphere", id: "ball", material: "stone", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: still } }],
  });
  const read = (type: "apart" | "inside", x: number, radius: number): AutoMoviePhysicsClearanceReading.IReading => {
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({ links: [ball(0.1), ball(radius)] });
    assert.ok(prepared.success);
    const answer = AutoMoviePhysicsClearanceReading.read({
      bodies: prepared.value, pairs: [{ type, a: 0, b: 1, gap: 0 }], places: Float64Array.of(0, 0, 0, 0, 0, 0, 1, x, 0, 0, 0, 0, 0, 1),
    });
    assert.ok(answer.success);
    const [first] = answer.value;
    assert.ok(first);
    return first;
  };

  test("apart and overlapping, the direction leads from one to the other", (): void => {
    for (const [x, distance] of [[0.5, 0.2], [0.25, -0.05]] as const) {
      const reading = read("apart", x, 0.2);
      assert.ok(Math.abs(reading.distance - distance) < 1e-9);
      assert.ok(Math.abs(reading.normal.x - 1) < 1e-9);
      assert.ok(Math.abs(reading.pointA.x - 0.1) < 1e-9 && Math.abs(reading.pointB.x - (x - 0.2)) < 1e-9);
    }
  });

  test("inside another one, what is left to the wall counts", (): void => {
    assert.ok(Math.abs(read("inside", 0.05, 0.3).distance - 0.15) < 1e-9);
  });
});
