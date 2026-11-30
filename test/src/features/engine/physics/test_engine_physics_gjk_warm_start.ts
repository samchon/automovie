import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * A GJK reading started from a prepared axis keeps valid bounds and settles a
 * pair that axis already separates beyond the floor at its first support.
 *
 * Two unit cubes, one centred at the origin and one at (2, 0.3, 0), stand 1 m
 * apart along X: their difference spans x in [-3, -1] and holds the origin's
 * projection in y and z, so its point nearest the origin is (-1, 0, 0) and the
 * cores' distance is exactly 1. Every lower bound must stay at or below 1 and
 * every upper bound at or above it, whatever axis starts the reading.
 *
 * Scenarios:
 *
 * 1. A cold reading run to convergence ends within a nanometre of 1 on both bounds
 *    and returns an axis along -X, from the second cube toward the first.
 * 2. That axis, passed to a reading with a 0.5 m floor, settles it at the first
 *    support: the same axis comes back and the lower bound certifies the
 *    floor.
 * 3. A poor axis along -Y still yields valid bounds and the same certified floor
 *    decision.
 * 4. A zero axis reads exactly as a cold reading.
 * 5. Cubes that overlap give no lower bound and no axis, with or without one.
 */
export function test_engine_physics_gjk_warm_start(): void {
  const a: ReturnType<typeof cube> = cube({ x: 0, y: 0, z: 0 });
  const b: ReturnType<typeof cube> = cube({ x: 2, y: 0.3, z: 0 });

  // 1. Cold, to convergence.
  const cold: ReturnType<typeof AutoMovieEnginePhysics.physicalShapeGjk> =
    AutoMovieEnginePhysics.physicalShapeGjk(a, b);
  TestValidator.predicate(
    "the cold bounds meet at the 1 m distance",
    nclose(cold.lower, 1, 1e-9) && nclose(cold.upper, 1, 1e-9),
  );
  const axis: IAutoMovieVector3 | undefined = cold.axis;
  TestValidator.predicate(
    "the cold reading returns an axis along -X",
    axis !== undefined &&
      axis.x < 0 &&
      nclose(axis.y / axis.x, 0, 1e-12) &&
      nclose(axis.z / axis.x, 0, 1e-12),
  );

  // 2. The prepared axis settles the floor at the first support.
  const warm: ReturnType<typeof AutoMovieEnginePhysics.physicalShapeGjk> =
    AutoMovieEnginePhysics.physicalShapeGjk(a, b, 0.5, axis);
  TestValidator.predicate(
    "the prepared axis ends the reading at once and comes back",
    warm.axis === axis,
  );
  TestValidator.predicate(
    "its bounds certify the floor and hold the distance",
    warm.lower >= 0.5 && warm.lower <= 1 + 1e-12 && warm.upper >= 1 - 1e-12,
  );

  // 3. A poor axis keeps valid bounds and the same decision.
  const poor: ReturnType<typeof AutoMovieEnginePhysics.physicalShapeGjk> =
    AutoMovieEnginePhysics.physicalShapeGjk(a, b, 0.5, { x: 0, y: -1, z: 0 });
  TestValidator.predicate(
    "a poor axis keeps valid bounds that certify the floor",
    poor.lower >= 0.5 && poor.lower <= 1 + 1e-12 && poor.upper >= 1 - 1e-12,
  );

  // 4. A zero axis is a cold start.
  const zero: ReturnType<typeof AutoMovieEnginePhysics.physicalShapeGjk> =
    AutoMovieEnginePhysics.physicalShapeGjk(a, b, undefined, {
      x: 0,
      y: 0,
      z: 0,
    });
  TestValidator.predicate(
    "a zero axis reads exactly as a cold reading",
    Object.is(zero.lower, cold.lower) && Object.is(zero.upper, cold.upper),
  );

  // 5. Overlapping cores.
  const inside: ReturnType<typeof cube> = cube({ x: 0.5, y: 0, z: 0 });
  for (const start of [undefined, { x: -1, y: 0, z: 0 }]) {
    const met: ReturnType<typeof AutoMovieEnginePhysics.physicalShapeGjk> =
      AutoMovieEnginePhysics.physicalShapeGjk(a, inside, 0.5, start);
    TestValidator.predicate(
      "overlapping cores give no lower bound and no axis",
      met.lower === -Infinity && met.axis === undefined,
    );
  }

  /** The eight corners of a unit cube centred on a point, no radius. */
  function cube(centre: IAutoMovieVector3): {
    points: IAutoMovieVector3[];
    radius: number;
  } {
    const points: IAutoMovieVector3[] = [];
    for (const x of [-0.5, 0.5])
      for (const y of [-0.5, 0.5])
        for (const z of [-0.5, 0.5])
          points.push({ x: centre.x + x, y: centre.y + y, z: centre.z + z });
    return { points, radius: 0 };
  }
}
