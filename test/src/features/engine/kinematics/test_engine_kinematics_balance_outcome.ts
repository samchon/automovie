import { test_engine_kinematics_balance_outcome as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_balance_outcome.test";

/**
 * `resolveBalanceOutcome(props)` classifies a push on a standing linear
 * inverted pendulum: the extrapolated centre x + v / w0 inside the base absorbs
 * it (Hof 2005), outside it the capture point diverges as d0 exp(w0 t) until a
 * foot lands within reach + margin, and past the fixed point d* = (reach +
 * margin) a / (a - 1), a = exp(w0 step), the body falls.
 *
 * Fixture: 70 kg, pendulum 1 m (w0 = sqrt g), centre (0, 1, 0) at rest, the
 * base the square [-0.1, 0.1]^2 on the floor, reach 0.5, margin 0.1, step 0.4
 * s; pushes along +x. Bounds: absorb m w0 0.1, step m w0 (0.1 + d* exp(-0.4
 * w0)).
 *
 * Scenarios:
 *
 * 1. The bounds equal those closed forms within 1e-9; no push absorbs with
 *    infinite bounds.
 * 2. A push of 0.9 x absorb is absorbed; its velocity is J / m and its angular
 *    momentum about the centre, applied at (0, 1.5, 0), is (0, 0, -0.5 J).
 * 3. A push of 1.1 x absorb takes one step, at x = 0.1 + 0.01 exp(0.4 w0).
 * 4. A push of twice the step bound falls with no steps.
 * 5. Zero mass and an empty support are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers absorbed, one-step and falling outcomes, including both thresholds and invalid mass or support.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the balance-outcome owner with explicit body mass, support vertices, centre, impulses and reach parameters. The tests read bounds, momentum and landings.
 * @evidence contracts/development/testing.md#independent-expectations The inverted pendulum gives x + v/w0 and exponential drift outside the base. The documented threshold formulas fix the branch boundaries. J divided by mass and the cross product with the half-metre lever independently fix the momentum.
 */
export function test_engine_kinematics_balance_outcome(): void {
  verify();
}
