import { test_engine_geometry_split_host_arch as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_host_arch.test";

/**
 * A top-end arch leaves both forks on the straight cut's ends and rises into
 * the host between them. The band uses the actual curved boundary, with a
 * continuous tangent plane through the interior of each outgoing fork line.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the top-end station direction and both fork invariants.
 * @evidence contracts/development/testing.md#behavioral-verification Exercises the split realization and reads its actual band between emitted columns.
 * @evidence contracts/development/testing.md#independent-expectations The fixture's host stations increase down the world z axis. Removing 2 mm along that axis moves the arc up by 2 mm at its centre and by 0 mm at either fork.
 * @evidence contracts/development/testing.md#distinguishing-cases Compares a cut arch with the existing open station ring at both forks and the outer arc midpoint.
 * @evidence contracts/development/testing.md#execution-ownership Uses the local analytic fixture without tessellating or reading assets.
 */
export function test_engine_geometry_split_host_arch(): void {
  verify();
}
