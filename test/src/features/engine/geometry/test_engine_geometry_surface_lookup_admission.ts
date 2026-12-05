import { test_engine_geometry_surface_lookup_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_surface_lookup_admission.test";

/**
 * Prepared offsets and cage layout inputs must publish complete in-range
 * surface addresses. A transition inverse must actually recover its chart
 * coordinate.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes placement, regular and singular lookup, finite narrow charts, dense output and atomic layout preflight.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the actual frame placement, surface inverse, vertex lookup and cage layout owners with shaped malformed and positive controls. Checks wrapped geometry and UV seams and verifies rejected emissions preserve earlier buffers.
 * @evidence contracts/development/testing.md#independent-expectations The warped chart has s=u(1+v)/2 and t=v. A narrow rectangle scales back to the same unit coordinates, while a line has no regular two-dimensional inverse. An affine UV midpoint between opposite endpoints is zero. A seam can reuse a geometry vertex while owning separate UV slots.
 */
export function test_engine_geometry_surface_lookup_admission(): void {
  verify();
}
