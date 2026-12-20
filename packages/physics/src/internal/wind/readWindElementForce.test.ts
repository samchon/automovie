import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { readWindElementForce } from "./readWindElementForce";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const PLATE: AutoMoviePhysicsWind.IElement = {
  area: 2,
  normal: { x: 1, y: 0, z: 0 },
  velocity: ZERO,
  air: ZERO,
  drag: 1,
  lift: 0,
  twoSided: false,
  density: 1.2,
};

describe("readWindElementForce", () => {
  const cases: [
    name: string,
    input: Partial<AutoMoviePhysicsWind.IElement>,
    expected: IAutoMovieVector3,
  ][] = [
    [
      "opposes a head-on wind",
      { air: { x: -10, y: 0, z: 0 } },
      { x: -120, y: 0, z: 0 },
    ],
    [
      "ignores the back of a one-sided plate",
      { air: { x: 10, y: 0, z: 0 } },
      ZERO,
    ],
    [
      "reverses the force when the other face is active",
      { air: { x: 10, y: 0, z: 0 }, twoSided: true },
      { x: 120, y: 0, z: 0 },
    ],
    [
      "adds the independent oblique lift and drag components",
      {
        normal: { x: 0, y: 1, z: 0 },
        velocity: { x: 5 * Math.sqrt(3), y: 5, z: 0 },
        lift: 1,
      },
      { x: -6.961524227066325, y: -107.94228634059948, z: 0 },
    ],
    [
      "uses only drag within ten degrees of the normal",
      { velocity: { x: 10, y: 1, z: 0 }, lift: 1 },
      { x: -120, y: -12, z: 0 },
    ],
    [
      "produces no force when the plate moves with the air",
      {
        velocity: { x: 3, y: 0, z: 0 },
        air: { x: 3, y: 0, z: 0 },
        lift: 1,
        twoSided: true,
      },
      ZERO,
    ],
  ];
  for (const [name, input, expected] of cases)
    it(name, () => {
      const actual = readWindElementForce({ ...PLATE, ...input });
      assert.ok(
        Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) < 1e-9,
      );
    });
});
