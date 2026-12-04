import { test_engine_geometry_sweep_rig_parameter_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_sweep_rig_parameter_admission.test";

/**
 * A parameter-corresponded sweep rig (`rigSweep`) admits its sample writers and
 * probes numerically: a refused product publishes nothing and keeps the prior
 * state.
 *
 * Fixture: a 1 m spine along y with the square section from (2a, a) to (4a, 3a)
 * at both ends; one sample or probe at (0.5, 0.125) with cell weights (0.2,
 * 0.2, 0.1, 0.1).
 *
 * Scenarios:
 *
 * 1. At a = 1 under a MIN_VALUE girth the writer still writes positive x and z.
 * 2. At a = 0.1 the same girth makes the product unrepresentable: the writer
 *    refuses ("scaled parameter sweep sample is not representable") and leaves
 *    its output (7s) untouched.
 * 3. A probe under a MAX_VALUE girth refuses the same way, keeping scales and
 *    probes, which a null pose leaves as they were.
 * 4. Cell weights (MIN_VALUE, MAX_VALUE, 0, 0) are refused ("parameter sweep cell
 *    weight is not representable").
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names subnormal products, overflow, invalid cell weights and transactional output preservation.
 * @evidence contracts/development/testing.md#behavioral-verification Writes and probes compiled parameter-corresponded samples under extreme girth and inspects the prior state on refusal.
 * @evidence contracts/development/testing.md#independent-expectations MIN_VALUE times the larger authored section coordinates stays positive at representable components. Reducing the section drives the product below the binary64 floor. MAX_VALUE can overflow the corresponding probe.
 */
export function test_engine_geometry_sweep_rig_parameter_admission(): void {
  verify();
}
