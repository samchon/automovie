import { test_engine_geometry_split_fan_skin as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_split_fan_skin.test";

/**
 * The fan split's skin is watertight, and its rows are as fine as its columns
 * at the loop.
 *
 * Fixture: `ConstructionSplitFan`, three children, realized with its skin at
 * chord 1e-4 m.
 *
 * Scenarios:
 *
 * 1. Every edge of the skin is used by exactly two triangles except the edges on
 *    the four free ends (z = 0.06 and z = -0.09 m), and none by more.
 * 2. Every band's mesh has a row of its own vertices no farther from its loop,
 *    along its station, than the loop's columns stand apart on average, and
 *    short of a quarter of its span.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names free ends, mesh edge incidence and required row spacing near each band loop.
 * @evidence contracts/development/testing.md#behavioral-verification Realizes a meshed three-child fan, counts edge use and measures the actual bands' closest rows.
 * @evidence contracts/development/testing.md#independent-expectations Only the four named open ends can have unmatched edges. Average adjacent loop spacing and a quarter of its span set independent upper bounds on the first row.
 */
export function test_engine_geometry_split_fan_skin(): void {
  verify();
}
