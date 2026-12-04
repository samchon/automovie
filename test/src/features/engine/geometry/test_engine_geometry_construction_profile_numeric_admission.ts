import { test_engine_geometry_construction_profile_numeric_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_construction_profile_numeric_admission.test";

/**
 * Admit numeric addresses and source readings of an original piecewise profile,
 * then read finite station, derivative and inspection results.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the authored and queried addresses, borrowed original callbacks, world derivative orders and sampling counts verified by the test.
 * @evidence contracts/development/testing.md#behavioral-verification Runs profile preparation and its returned readers, the original grid builder, and the public inspection sampler with finite controls and malformed or unrepresentable operands. Verifies named admission errors, false or null where the reader returns an absence, and source exception identity.
 * @evidence contracts/development/testing.md#independent-expectations A radius-two circle makes one turn in four original clock units. At its quarter turn the point is two millimetres along the frame's z direction, its tangent is minus four pi along x per normalized coordinate, and its second derivative is minus eight pi squared along z. The inspection fixture converts ten millimetres to 0.01 metres on a straight tube.
 */
export function test_engine_geometry_construction_profile_numeric_admission(): void {
  verify();
}
