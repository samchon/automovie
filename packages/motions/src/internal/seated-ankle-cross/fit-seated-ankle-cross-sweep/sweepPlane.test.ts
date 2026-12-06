import { AutoMovieEnginePhysics, AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import type { ISweepPlane } from "./ISweepPlane";
import { projectionScale } from "./projectionScale";
import { sweepPlane } from "./sweepPlane";

describe("sweepPlane", () => {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const RADIUS: number = 0.06;
  const fixed: ISeatedAnkleCrossShape = {
    bone: "leftUpperLeg",
    slot: 0,
    pose: { position: { x: 0.1, y: 0.5, z: 0.2 }, rotation: IDENTITY },
    shape: {
      kind: "sphere",
      id: "thigh",
      material: "skin",
      radius: RADIUS,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    },
    bounds: { min: { x: 0.04, y: 0.44, z: 0.14 }, max: { x: 0.16, y: 0.56, z: 0.26 } },
  };
  const boundsOf = AutoMovieEnginePhysics.preparePhysicalShapeBounds(fixed.shape);

  test("has no plane for a zero direction", () => {
    assert.equal(sweepPlane({ x: 0, y: 0, z: 0 }, fixed, boundsOf), undefined);
  });

  test("keeps world Y for an upward sweep: the fixed top is its centre height plus radius", () => {
    const plane: ISweepPlane = sweepPlane({ x: 0, y: 2, z: 0 }, fixed, boundsOf)!;
    assert.ok(Math.abs(AutoMovieEngineQuaternion.rotateVectorY(plane.rotation, { x: 0, y: 1, z: 0 }) - 1) < 1e-12);
    assert.ok(Math.abs(plane.fixedMaximum - (0.5 + RADIUS)) < 1e-12);
    assert.equal(plane.fixedScale, projectionScale(fixed));
  });

  test("flips a downward sweep so the fixed top lies at the negated height plus radius", () => {
    const plane: ISweepPlane = sweepPlane({ x: 0, y: -1, z: 0 }, fixed, boundsOf)!;
    assert.ok(Math.abs(plane.fixedMaximum - (-0.5 + RADIUS)) < 1e-12);
  });

  test("turns any sweep direction onto world +Y", () => {
    for (const direction of [
      { x: 1, y: 0, z: 0 },
      { x: 0.3, y: -0.4, z: 0.866 },
      { x: -2, y: 1, z: -1 },
    ] as IAutoMovieVector3[]) {
      const plane: ISweepPlane = sweepPlane(direction, fixed, boundsOf)!;
      const length: number = Math.hypot(direction.x, direction.y, direction.z);
      const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(plane.rotation, {
        x: direction.x / length,
        y: direction.y / length,
        z: direction.z / length,
      });
      assert.ok(Math.abs(turned.y - 1) < 1e-12, `${direction.x} ${direction.y} ${direction.z}`);
      // A sphere's top along the sweep is its centre's projection plus its radius.
      const centre: number =
        (fixed.pose.position.x * direction.x +
          fixed.pose.position.y * direction.y +
          fixed.pose.position.z * direction.z) /
        length;
      assert.ok(Math.abs(plane.fixedMaximum - (centre + RADIUS)) < 1e-12);
    }
  });
});
