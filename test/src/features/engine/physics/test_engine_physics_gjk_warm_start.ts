import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * Retain the support direction that proves the published lower endpoint.
 *
 * Scenarios:
 *
 * 1. Two unit cubes admit the same floor with different first-probe intervals.
 * 2. A later feasible segment disproves a floor while the first axis still wins.
 * 3. Reversing a pair reverses its explicit axis. Interleaved reads own results.
 * 4. Zero and nonfinite seeds share the cold path, and a wrong-way seed stays safe.
 * 5. Carry the measured axis through changed placements of the same pair.
 *    Compare the resulting intervals to cold reads and exact cube gaps.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios pin the first support, proof retention, and independent read ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Both prepared readers take ordered cube cores and explicit directions from the public Physics SDK.
 * @evidence contracts/development/testing.md#independent-expectations Cube coordinate ranges give the exact gap, first projection, and the feasible segment upper bound.
 */
export function test_engine_physics_gjk_warm_start(): void {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const displaced: IAutoMovieVector3 = { x: 2, y: 0, z: 0 };
  const offset: IAutoMovieVector3 = { x: 2, y: 0.25, z: 0.5 };
  const axial: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const oblique: IAutoMovieVector3 = { x: -1, y: -0.25, z: 0 };
  const box: IAutoMoviePhysicalShapeBox = {
    id: "cube",
    material: "fixture",
    kind: "box",
    halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
    transform: at(origin),
  };
  const place: ReturnType<
    typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid
  > = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(box);
  for (const placed of [false, true]) {
    const floor: AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds = prepare(0.5);
    const first: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(origin),
      at(displaced),
      axial,
    );
    const tilted: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(origin),
      at(displaced),
      oblique,
    );
    TestValidator.predicate(
      "first axial support proves the exact distance",
      first.lower === 1 && first.upper === 1,
    );
    const projected: number = 0.75 / Math.sqrt(17 / 16);
    TestValidator.predicate(
      "the oblique first probe stops at its support plane and feasible vertex",
      tilted.lower >= 0.5 &&
        tilted.lower <= projected &&
        nclose(tilted.lower, projected, 1e-14) &&
        tilted.upper >= Math.sqrt(2) &&
        nclose(tilted.upper, Math.sqrt(2), 1e-14),
    );
    checkAxis(tilted, oblique, displaced);
    const equal: AutoMovieEnginePhysicsGjkTypes.IBound = prepare(1)(
      at(origin),
      at(displaced),
      axial,
    );
    TestValidator.predicate(
      "the exact equality keeps the floor",
      equal.lower === 1,
    );
    const failed: AutoMovieEnginePhysicsGjkTypes.IBound = prepare(17 / 16)(
      at(origin),
      at(offset),
      axial,
    );
    TestValidator.predicate(
      "a reduced segment disproves the floor without losing the first plane",
      failed.lower === 1 &&
        failed.upper >= Math.sqrt(33 / 32) &&
        nclose(failed.upper, Math.sqrt(33 / 32), 1e-14) &&
        failed.upper < 17 / 16,
    );
    checkAxis(failed, axial, offset);
    const reversed: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(displaced),
      at(origin),
      { x: 1, y: 0, z: 0 },
    );
    checkAxis(reversed, { x: 1, y: 0, z: 0 }, { x: -2, y: 0, z: 0 });
    const again: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(origin),
      at(displaced),
      first.axis,
    );
    checkAxis(again, axial, displaced);
    TestValidator.predicate(
      "the result cannot alias the caller's seed or an earlier result",
      first.axis !== axial &&
        again.axis !== first.axis &&
        again.lower === first.lower &&
        again.upper === first.upper,
    );
    const read: AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds = prepare();
    const cold: AutoMovieEnginePhysicsGjkTypes.IBound = read(
      at(origin),
      at(displaced),
    );
    for (const seed of [origin, { x: Infinity, y: 0, z: 0 }]) {
      const absent: AutoMovieEnginePhysicsGjkTypes.IBound = read(
        at(origin),
        at(displaced),
        seed,
      );
      TestValidator.predicate(
        "an unusable seed gives the cold result",
        absent.lower === cold.lower && absent.upper === cold.upper,
      );
    }
    const wrong: AutoMovieEnginePhysicsGjkTypes.IBound = floor(
      at(origin),
      at(displaced),
      { x: 1, y: 0, z: 0 },
    );
    TestValidator.predicate(
      "the wrong seed still encloses the gap",
      wrong.lower <= 1 && wrong.upper >= 1,
    );

    let carried: IAutoMovieVector3 | undefined = cold.axis;
    for (const next of [
      { x: 2.125, y: -0.125, z: 0.25 },
      { x: 1.75, y: 0.125, z: -0.25 },
      { x: 2, y: 0.25, z: 0.5 },
    ]) {
      const warm: AutoMovieEnginePhysicsGjkTypes.IBound = read(
        at(origin),
        at(next),
        carried,
      );
      const fresh: AutoMovieEnginePhysicsGjkTypes.IBound = read(
        at(origin),
        at(next),
      );
      carried = warm.axis;
      const expected: number = next.x - 1;
      TestValidator.predicate(
        "the previous axis remains valid after the pair moves",
        carried !== undefined && [warm, fresh].every(({ lower, upper }) =>
          lower <= expected && upper >= expected &&
          nclose(lower, expected, 1e-9) && nclose(upper, expected, 1e-9),
        ),
      );
    }

    function prepare(
      limit?: number,
    ): AutoMovieEnginePhysicsGjkTypes.PlacedPairBounds {
      if (placed)
        return AutoMovieEnginePhysics.preparePhysicalShapeGjkPair(
          box,
          box,
          limit,
        );
      const live: ReturnType<
        typeof AutoMovieEnginePhysics.preparePhysicalShapeGjk
      > = AutoMovieEnginePhysics.preparePhysicalShapeGjk(limit);
      return (a, b, seed) => live(place(a), place(b), seed);
    }
  }

  function checkAxis(
    bound: AutoMovieEnginePhysicsGjkTypes.IBound,
    expected: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): void {
    const axis: IAutoMovieVector3 = bound.axis!;
    const length: number = Math.hypot(axis.x, axis.y, axis.z);
    const direction: number =
      (axis.x * expected.x + axis.y * expected.y + axis.z * expected.z) /
      (length * Math.hypot(expected.x, expected.y, expected.z));
    // A unit cube contributes half the sum of the absolute components.
    const plane: number =
      (-(axis.x * b.x + axis.y * b.y + axis.z * b.z) -
        Math.abs(axis.x) -
        Math.abs(axis.y) -
        Math.abs(axis.z)) /
      length;
    TestValidator.predicate(
      "the returned axis independently proves the lower endpoint",
      nclose(direction, 1, 1e-14) && plane >= bound.lower,
    );
  }
}

function at(position: IAutoMovieVector3): IAutoMovieRigidTransform {
  return { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}
