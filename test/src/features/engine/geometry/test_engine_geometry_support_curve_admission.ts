import { test_engine_geometry_support_curve_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_support_curve_admission.test";

/**
 * Support curves admit harmonics with an exact bounded power-of-two partition
 * and representable convex curve qualifications.
 *
 * Independent circle and translated harmonic controls verify the public
 * millimetre and phase conventions. A large finite circle retains both its
 * perimeter and approximation estimate. A partition that is not a bounded power
 * of two, unresolved curvature and infinite perimeter throw.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the exact partitions, circle and harmonic outputs, finite large radius and independent refusal branches.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public support generator and reads endpoint and handle coordinates, turn intervals and emitted measures. Checks actual diagnostic text for malformed input and nonfinite output arithmetic.
 * @evidence contracts/development/testing.md#independent-expectations A constant support radius has perimeter 2*pi*r and its derivative vanishes. A first harmonic translates the curve, and the small second harmonic has a minimum radius of 8.5 mm before its known angular remainder. The same analytic perimeter and Hermite estimate scale linearly with a larger circle.
 */
export function test_engine_geometry_support_curve_admission(): void {
  verify();
}
