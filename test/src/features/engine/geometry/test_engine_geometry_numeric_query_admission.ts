import { test_engine_geometry_numeric_query_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_numeric_query_admission.test";

/**
 * Length and spatial measurements reject out-of-domain values at their owning
 * boundaries while retaining valid curve, convex hull, and mesh results.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names physical integration, projection enclosures, winding, typed feature buffers and pure topology identifiers.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the five public boundaries with valid authored examples and independently malformed panels, points, directions, positions, reach and indices. Covers both ArrayLike typed buffers and large geometry-free identities.
 * @evidence contracts/development/testing.md#independent-expectations Unit-speed linear cubic length is one millimetre. Two points separated by two metres along X admit a positive conservative bound and zero direction proves nothing. A closed outward tetrahedron winds once around its interior. Two correctly wound perpendicular triangles meeting at the authored edge give one concave feature. An oriented loop around one triangle selects its original ordinal.
 */
export function test_engine_geometry_numeric_query_admission(): void {
  verify();
}
