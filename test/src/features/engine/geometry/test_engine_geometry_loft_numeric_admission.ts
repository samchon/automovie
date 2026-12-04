import { test_engine_geometry_loft_numeric_admission as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_loft_numeric_admission.test";

/**
 * Admit physical stations and three-dimensional ring coordinates before using
 * their ordered gaps and projected area. World placement evaluates the full
 * frame product rule and keeps overflow and foreign getter failures observable
 * at their respective boundaries.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names borrowed valid geometry, analytic world derivatives, station rise refusals and failure precedence.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the real station and ring checks and the public world-jet placement. Exercises a nonpositive least step, a short rise, finite overflow and a later required getter.
 * @evidence contracts/development/testing.md#independent-expectations Three vertices form a right triangle in X/Z whatever their finite heights. The world derivatives follow from separately chosen axis motions and local coefficients, including the two first-derivative products in world ss and st.
 */
export function test_engine_geometry_loft_numeric_admission(): void {
  verify();
}
