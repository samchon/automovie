import { test_engine_geometry_split_host_arch_profile as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_host_arch_profile.test";

/**
 * A profiled split with an arched host continues the host's normal curvature at
 * both forks and gives the two median bands one local shape. Its arc reads the
 * host curvature in the turned ribbon direction.
 */
export function test_engine_geometry_split_host_arch_profile(): void {
  verify();
}
