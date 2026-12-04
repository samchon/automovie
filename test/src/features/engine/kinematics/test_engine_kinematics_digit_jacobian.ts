import { test_engine_kinematics_digit_jacobian as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_digit_jacobian.test";

/**
 * World point and direction columns agree with independently posed links.
 *
 * Scenarios:
 * 1. Check both columns near a distal limit, in world space away from the
 *    origin. Compare with closed forms and degree-valued central differences.
 * 2. Drive the distal joint at minus half the proximal rate. Check both goal
 *    forms and the zero driven column after mutating the original coupling.
 * 3. Fit an interior point and normal from the flexion bound. Exercise both
 *    clinical rotation orders, both priorities, and an affine frame supplied
 *    through the rig alone or through both the rig and the fit inputs.
 * 4. Reverse the normal with a half turn at a fixed point on the hinge axis
 *    under both point and plane priority, including symmetric limits that
 *    place the range midpoint at the antipodal seed.
 * 5. Give the hinge a point off its axis. With incompatible point and normal
 *    goals, preserve the point under point priority and minimize the combined
 *    plane distance and facing error under plane priority.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the physical columns, limits, coupling, units and clinical frame variants.
 * @evidence contracts/development/testing.md#behavioral-verification Reads both public Jacobian operations and fits a point and normal on a one-joint rig.
 * @evidence contracts/development/testing.md#independent-expectations Planar sines and cosines and central differences give the columns for one- and two-metre links. The product of two rotation matrices gives each order's fit target. A half turn around +Z carries +X to -X and leaves +Z fixed. For the off-axis point the squared plane and facing residual is 3 + cos(angle)^2, with minima at the quarter turns. The 5e-4 chord tolerance exceeds two 0.01-degree resolution steps on a unit lever.
 */
export function test_engine_kinematics_digit_jacobian(): void {
  verify();
}
