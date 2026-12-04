import { test_engine_geometry_separation_refusals as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_separation_refusals.test";

/**
 * The separation bounds (`boundConvexSeparation`, `boundProjectionSeparation`)
 * and the resident query (`createMeshSeparationQuery`) refuse unrepresentable
 * arithmetic and malformed work by name instead of returning a separation a
 * consumer could accept.
 *
 * Fixture: the unit right triangle as the resident mesh.
 *
 * Scenarios:
 *
 * 1. An empty feature ("nonempty vertex runs"), target -1 ("nonnegative"), an
 *    empty projection ("nonempty vertices"), a projection difference of 2
 *    MAX_VALUE ("representable"), an enclosure past finite range ("overflowing
 *    infinity") and an overflowing face ("face differences") refuse.
 * 2. An empty resident ("nonempty resident"), index 9 ("vertex"), and coordinates
 *    of 1e39, finite in binary64 but not in Float32 ("represented resident
 *    vertices"), refuse; the same coordinates in binary64 are admitted.
 * 3. A point 1 above the resident with gap 0.5 and one unit of work is certified;
 *    negative clearance, a negative budget and an empty query refuse. At zero
 *    clearance, a positive gap still certifies with the same one-unit charge.
 *    Invalid requests spend nothing.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names arithmetic and work-limit refusal classes, float representation difference and positive and strict-zero controls, and validation before work spending.
 * @evidence contracts/development/testing.md#behavioral-verification Feeds malformed point sets and resident data to the public bound and query owners and checks the reported causes and normal control.
 * @evidence contracts/development/testing.md#independent-expectations Separating opposite maximum finite coordinates exceeds binary64 range, and 1e39 exceeds Float32 but fits binary64. A point one unit above the triangle exceeds the 0.5 target.
 */
export function test_engine_geometry_separation_refusals(): void {
  verify();
}
