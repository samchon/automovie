import { test_engine_geometry_triangle_attachment_contact as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_triangle_attachment_contact.test";

/**
 * An attachment fan's seat on a non-axis-aligned triangle differs once both are
 * rounded; the contact cap (`boundTriangleAttachmentContact`, read through a
 * float32 separation query) bounds that registration travel.
 *
 * Fixture: the support (0.1, 0.2, 0.7), (0.6, 0.3, 0.1), (0.2, 0.7, 0.1) on the
 * plane x + y + z = 1, weights (0.25, 0.5, 0.25).
 *
 * Scenarios:
 *
 * 1. The binary64 seat (`interpolateTrianglePoint`) is (0.375, 0.375, 0.25) within
 *    1e-15.
 * 2. The Float32-rounded support's affine height over the seat's (x, y) stands
 *    above the seat.
 * 3. Fans rising 0.01 and 1e-6 from the seat (Float32-rounded) are certified with
 *    their canonical metadata, leave their inputs unchanged and spend some
 *    budget; the shallower one's cap is over 100 times the steeper one's.
 * 4. A fan or support missing a point ("complete fan") and a support whose
 *    differences overflow ("differences") are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names binary64 seat, Float32 registration difference, slope comparison, admitted contact and malformed fan inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the actual barycentric seat and compares a Float32 rounded support and two clearance fans through the contact and separation owners.
 * @evidence contracts/development/testing.md#independent-expectations The three weighted points give (0.375,0.375,0.25). The rounded affine plane lies above it at the same chart coordinates, and the shallower fan needs the greater allowance.
 */
export function test_engine_geometry_triangle_attachment_contact(): void {
  verify();
}
