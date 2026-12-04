import { test_engine_geometry_mesh_ray_large_partition as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_mesh_ray_large_partition.test";

/**
 * Every face remains reachable across a sampled median partition.
 *
 * @evidence contracts/development/common.md#meaningful-documentation A permutation of 607 separated faces exercises the large-range selection branch.
 * @evidence contracts/development/testing.md#behavioral-verification Casts through each face of one prepared public caster at an inclusive distance.
 * @evidence contracts/development/testing.md#independent-expectations Each ray starts one metre above the interior of exactly one horizontal triangle, whose input ordinal is known.
 */
export function test_engine_geometry_mesh_ray_large_partition(): void {
  verify();
}
