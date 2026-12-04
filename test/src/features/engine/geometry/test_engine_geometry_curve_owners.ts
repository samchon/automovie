import { test_engine_geometry_curve_owners as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_curve_owners.test";

/**
 * Engine curve owners admit in-domain data and preserve caller isolation.
 *
 * Scenarios:
 *
 * 1. Scalar supports are snapshotted and scalar queries reject extrapolation.
 * 2. Vector supports are cloned and frozen while finite extrapolation remains
 *    supported.
 * 3. Curve grid and parametric atlas guards reject out-of-domain sampling budgets.
 * 4. Primitive phase partitions and boundary fullJ fields reject mismatched
 *    counts.
 * 5. A context clones and freezes its publication and rejects copied tokens.
 * 6. Large finite geometry never publishes NaN normals after overflowed crosses.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names snapshot ownership, extrapolation policy, numeric budget checks, boundary admission and finite output.
 * @evidence contracts/development/testing.md#behavioral-verification Calls PCHIP and curve owners before and after input mutation, then observes frozen copies, copied-token refusal and geometry under extreme finite input.
 * @evidence contracts/development/testing.md#independent-expectations The linear supports give independent exact samples and extrapolation. A copied boundary token has no owner identity. Mismatched counts and out-of-range work limits violate their declared input domains.
 */
export function test_engine_geometry_curve_owners(): void {
  verify();
}
