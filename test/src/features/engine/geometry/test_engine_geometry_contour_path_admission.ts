import { test_engine_geometry_contour_path_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_contour_path_admission.test";

/**
 * A contour strip admits saved geometry on its station planes and reports only
 * representable generated areas.
 *
 * The triangular prism preserves metre positions, saved ordinals, closed rings
 * and an independent wall area. Rotating both starting ordinals changes the
 * first triangle. Repeated strips preserve finite faces and report incidence.
 * Points off their station plane, negative objectives and out-of-range starts
 * throw. Tests distinguish collapsed faces, cross-product overflow,
 * square-millimetre conversion overflow and overflow of the whole pair's area.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the valid strip, retained incidence warnings, malformed inputs and the distinct arithmetic limits on a face and a whole pair.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public Curve entry point with authored triangular rings and complete walks. Tests mesh and report values, error messages and omission diagnostics.
 * @evidence contracts/development/testing.md#independent-expectations Six triangles form the side walls of a right triangular prism. Its area is (2 + sqrt(2)) times width times station separation in square millimetres. The chosen magnitudes independently place the projected winding, individual area conversion and pair accumulation on either side of their representable limits.
 */
export function test_engine_geometry_contour_path_admission(): void {
  verify();
}
