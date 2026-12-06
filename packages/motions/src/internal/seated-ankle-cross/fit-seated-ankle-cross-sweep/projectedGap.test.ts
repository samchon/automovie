import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISeatedAnkleCrossShape } from "../ISeatedAnkleCrossShape";
import { projectedGap } from "./projectedGap";
import { projectionScale } from "./projectionScale";

describe("projectedGap", () => {
  const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const moving: ISeatedAnkleCrossShape = {
    bone: "rightFoot",
    slot: 1,
    pose: { position: { x: 0.2, y: 0.3, z: -0.1 }, rotation: IDENTITY },
    shape: {
      kind: "sphere",
      id: "foot",
      material: "skin",
      radius: 0.04,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
    },
    bounds: { min: { x: 0.16, y: 0.26, z: -0.14 }, max: { x: 0.24, y: 0.34, z: -0.06 } },
  };

  test("is negative infinity without a sweep plane, so the exact pair query decides", () => {
    assert.equal(
      projectedGap(undefined, moving, () => {
        throw new Error("unread");
      }),
      -Infinity,
    );
  });

  test("subtracts the fixed maximum and a positive roundoff bound from the moving minimum", () => {
    const seen: number[] = [];
    const gap: number = projectedGap(
      { rotation: IDENTITY, fixedMaximum: 0.1, fixedScale: 2 },
      moving,
      (y: number, rotation: IAutoMovieQuaternion): number => {
        seen.push(y);
        assert.deepEqual(rotation, IDENTITY);
        return y - 0.04;
      },
    );
    // Under the identity the moving minimum is 0.3 - 0.04 = 0.26.
    assert.deepEqual(seen, [0.3]);
    const exact: number = 0.26 - 0.1;
    assert.ok(gap < exact);
    // The bound scales with the magnitudes: (2 + scale) * 64 eps, to first order.
    const bound: number = (2 + projectionScale(moving)) * 64 * Number.EPSILON;
    assert.ok(Math.abs(exact - gap - bound) < 1e-2 * bound);
  });

  test("projects the moving pose onto the plane's rotated up axis", () => {
    // A quarter turn about world Z carries local +X onto world +Y.
    const half: number = Math.SQRT1_2;
    const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: half, w: half };
    const seen: IAutoMovieVector3[] = [];
    projectedGap(
      { rotation, fixedMaximum: 0, fixedScale: 1 },
      moving,
      (y: number): number => {
        seen.push({ x: 0, y, z: 0 });
        return y;
      },
    );
    assert.equal(seen.length, 1);
    assert.ok(Math.abs(seen[0]!.y - 0.2) < 1e-12);
  });
});
