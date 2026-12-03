import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshRayCaster,
  IAutoMovieMeshRayHit,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";

/**
 * Compiled rays preserve admission and hit order across median splits.
 *
 * Scenarios:
 *
 * 1. A unit triangle covers inclusive and unbounded travel, extreme direction
 *    scales, exclusions, snapshot ownership and invalid inputs.
 * 2. Opposite windings straddle a descendant split at equal centroids on its
 *    axis. Alternate hit, miss and excluded reads on two prepared casters.
 *    A nested read on the same caster crosses a different branch.
 * 3. A hit precedes an overflowing triangle in one leaf. Excluding the hit
 *    exposes the overflow, and a later query still returns the hit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names admission, snapshot ownership, stable split ties, repeat and nested reads, and arithmetic refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls all three public reads on a single triangle and on meshes that require multiple levels of traversal.
 * @evidence contracts/development/testing.md#independent-expectations The unit planes lie at z = 0. Equal X and Z direction magnitudes give sqrt(2)/4 metres from (0,0.25,0.25). At the coincident edge, opposite determinant signs give opposite computed zeros. Twice 1.2e308 overflows travel and 1e155 squared overflows the determinant.
 */
export function test_engine_geometry_mesh_ray_admission(): void {
  const create = AutoMovieEngineGeometry.createMeshRayCaster;
  const mesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2],
    normals: null,
    uvs: null,
    skin: null,
  };
  const ray: IAutoMovieMeshRayCaster = create(mesh);
  const origin = [0.2, 0.2, 1] as const;
  const down = [0, 0, -1] as const;
  const travel: number | null = ray.nearest(origin, down, 1, 1);
  const open: IAutoMovieMeshRayHit | null = ray.nearestHit(
    origin,
    down,
    Infinity,
  );
  TestValidator.predicate(
    "admitted finite and open travel bounds",
    travel !== null &&
      nclose(travel, 1, 1e-15) &&
      open?.triangle === 0 &&
      nclose(open.distance, 1, 1e-15) &&
      ray.blocked(origin, down, 1),
  );
  TestValidator.equals(
    "origin-face exclusion",
    ray.nearestHit(origin, down, 2, 0, { excludedTriangles: new Set([0]) }),
    null,
  );
  for (const scale of [Number.MIN_VALUE, Number.MAX_VALUE]) {
    const hit: IAutoMovieMeshRayHit | null = ray.nearestHit(
      [0, 0.25, 0.25],
      [scale, 0, -scale],
      Infinity,
    );
    TestValidator.predicate(
      "unit travel under extreme finite direction scales",
      hit?.triangle === 0 && nclose(hit.distance, Math.SQRT2 / 4, 1e-15),
    );
  }
  mesh.positions.fill(45);
  const copied: number | null = ray.nearest(origin, down, 2);
  TestValidator.predicate(
    "copied geometry",
    copied !== null && nclose(copied, 1, 1e-15),
  );
  const far: number = 1.2e308;
  const invalid: [string, () => unknown, string][] = [
    [
      "zero direction",
      () => ray.nearest(origin, [0, 0, 0], 2),
      "nonzero direction",
    ],
    [
      "out-of-range exclusion",
      () =>
        ray.nearestHit(origin, down, 2, 0, {
          excludedTriangles: new Set([1]),
        }),
      "original triangles",
    ],
    [
      "unrepresentable travel",
      () =>
        create({
          ...mesh,
          positions: [0, 0, far, 1, 0, far, 0, 1, far],
        }).nearestHit([0.2, 0.2, -far], [0, 0, 1], Infinity),
      "overflows for triangle 0",
    ],
  ];
  TestValidator.equals(
    "invalid ray, mesh and arithmetic cases",
    invalid
      .filter(([, attempt, message]) => !throwsError(attempt, message))
      .map(([name]) => name),
    [],
  );

  // The root splits on X. Its right child splits on Y between the two faces
  // spanning the ray origin. Their equal Y centroids retain X order, so the
  // right-first walk tests reverse winding first and forward winding last.
  const stacked: IAutoMovieMesh = { ...mesh, indices: null, positions: [] };
  const placements: readonly (readonly [number, number])[] = [
    [2, 0],
    [1, 0],
    [0, -20],
    [0, -10],
    [3, 10],
    [3, 20],
    [-60, 0],
    [-70, 0],
    [-80, 0],
    [-90, 0],
    [-100, 0],
    [-110, 0],
  ];
  for (const [i, [x, y]] of placements.entries()) {
    const a: readonly number[] = [x - 5, y, 0];
    const b: readonly number[] = [x + 5, y, 0];
    const c: readonly number[] = [x - 5, y + 2, 0];
    stacked.positions.push(...a, ...(i === 0 ? c : b), ...(i === 0 ? b : c));
  }
  const split: IAutoMovieMeshRayCaster = create(stacked);
  const peer: IAutoMovieMeshRayCaster = create(stacked);
  const edge = [0, 0, 0] as const;
  const above = [0, 0, 1] as const;
  const excludeForward = { excludedTriangles: new Set([1]) };
  for (let repeat: number = 0; repeat < 2; ++repeat) {
    const hit: IAutoMovieMeshRayHit | null = split.nearestHit(edge, down, 0);
    TestValidator.predicate(
      "lowest original ordinal wins and last visit supplies the raw zero",
      hit?.triangle === 0 && Object.is(hit.distance, 0),
    );
    TestValidator.predicate(
      "peer retains the reverse-winding zero after exclusion",
      Object.is(peer.nearest(edge, down, 0, 0, excludeForward), -0),
    );
    TestValidator.predicate(
      "a shorter upper bound misses",
      !split.blocked(above, down, 0),
    );
    const inclusive: IAutoMovieMeshRayHit | null = split.nearestHit(
      above,
      down,
      1,
      1,
    );
    TestValidator.predicate(
      "the tied edge is one metre down at both travel endpoints",
      inclusive?.triangle === 0 && nclose(inclusive.distance, 1, 1e-15),
    );
    TestValidator.predicate(
      "the prepared caster also preserves the excluded zero",
      Object.is(split.nearest(edge, down, 0, 0, excludeForward), -0),
    );
  }

  // Looking up an exclusion is a live input. The nested left-branch read must
  // leave the outer read's pending right-subtree visit intact.
  class NestedReadExclusions extends Set<number> {
    override has(ordinal: number): boolean {
      const nested: IAutoMovieMeshRayHit | null = split.nearestHit(
        [-90, 0, 1],
        down,
        1,
        1,
      );
      TestValidator.predicate(
        "nested read reaches the left subtree",
        nested?.triangle === 9 && nclose(nested.distance, 1, 1e-15),
      );
      return super.has(ordinal);
    }
  }
  const nested: IAutoMovieMeshRayHit | null = split.nearestHit(
    edge,
    down,
    0,
    0,
    {
      excludedTriangles: new NestedReadExclusions(),
    },
  );
  TestValidator.predicate(
    "nested traversal leaves the outer triangle order intact",
    nested?.triangle === 0 && Object.is(nested.distance, 0),
  );

  // The median X split puts the unit face before the huge face in the right
  // leaf. The point triangles set the split and cannot intersect this ray.
  const huge: number = 1e155;
  const overflow: IAutoMovieMeshRayCaster = create({
    ...stacked,
    positions: [
      ...[0, 0, 0, huge, 0, 0, 0, huge, 0],
      ...[0, 0, 0, 1, 0, 0, 0, 1, 0],
      ...[-110, -100, -90, 1e156].flatMap((x: number): number[] => [
        x, 0, 0, x, 0, 0, x, 0, 0,
      ]),
    ],
  });
  TestValidator.predicate(
    "blocked exits at the unit face",
    overflow.blocked(origin, down, 1),
  );
  TestValidator.predicate(
    "excluding the unit face exposes the determinant overflow",
    throwsError(
      (): boolean =>
        overflow.blocked(origin, down, 1, 0, {
          excludedTriangles: new Set([1]),
        }),
      "overflows for triangle 0",
    ),
  );
  TestValidator.predicate(
    "blocked repeats after refusal",
    overflow.blocked(origin, down, 1),
  );
}
