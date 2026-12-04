import { test_engine_physics_physical_angular_momentum_integrator as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_physical_angular_momentum_integrator.test";

/**
 * The smart integrator acts only while the body is stuck, as IHMC's
 * `AngularMomentumIntegrator.update` l.55-88 does: a plan moving faster than
 * the 0.06 m/s threshold clears it; a centre of mass slower than the threshold
 * makes the body stuck, and it stays stuck until the plan moves; while stuck
 * the integral gathers K_i dt e, decays by the leak ratio to the power dt and
 * is held within its maximum length.
 *
 * Scenarios, K_i 2.0 and dt 0.01 s unless set:
 *
 * 1. A moving plan: not stuck, a zero integral, whatever the state was.
 * 2. A slow centre of mass at rest: stuck, the integral 2 * 0.01 * e, then twice
 *    that on the next update.
 * 3. A fast centre of mass after that: still stuck, and the integral grows.
 * 4. A fast centre of mass from a new state: not stuck, a zero integral.
 * 5. The smart integrator off: stuck, but a zero integral.
 * 6. A leak of 0.25 per second over dt 0.5 halves the old integral; a maximum of 1
 *    cm holds a longer one to 1 cm along itself; a K_i under 1e-10 zeroes it.
 * 7. `reset` keeps the integral and clears the flag; a new integrator is not stuck
 *    with a zero integral.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines stuck detection, reset by moving plan, leak, integral saturation and the small-gain boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Advances the integrator over moving and still plans, slow and fast centers, disabled smart integration, leakage, clamping and reset.
 * @evidence contracts/development/testing.md#independent-expectations At gain 2 and dt 0.01 the first change is 0.02e. A per-second leak of 0.25 halves an existing integral over 0.5 s and clamping limits its norm to 1 cm.
 */
export function test_engine_physics_physical_angular_momentum_integrator(): void {
  verify();
}
