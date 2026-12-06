import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import { projectionScale } from "./projectionScale";

describe("projectionScale", () => {
  const row = (
    position: { x: number; y: number; z: number },
    origin: { x: number; y: number; z: number },
    min: { x: number; y: number; z: number },
    max: { x: number; y: number; z: number },
  ): ISeatedAnkleCrossShape => ({
    bone: "leftLowerLeg",
    slot: 0,
    pose: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    shape: {
      kind: "sphere",
      id: "shin",
      material: "skin",
      radius: 0.05,
      transform: { position: origin, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    bounds: { min, max },
  });

  test("bounds every magnitude the projected minimum's arithmetic touches", () => {
    // 1 + |pose| (0.5 + 0.25 + 1) + |origin| (0.1 + 0 + 0.05)
    // + farthest bound per axis from the pose (0.25, 0.5, 0.125).
    const scale: number = projectionScale(
      row(
        { x: 0.5, y: -0.25, z: 1 },
        { x: -0.1, y: 0, z: 0.05 },
        { x: 0.25, y: -0.75, z: 0.875 },
        { x: 0.6, y: 0.1, z: 1.1 },
      ),
    );
    assert.ok(Math.abs(scale - 3.775) < 1e-12);
  });

  test("is one for a degenerate collider at the origin", () => {
    const zero = { x: 0, y: 0, z: 0 };
    assert.equal(projectionScale(row(zero, zero, zero, zero)), 1);
  });
});
