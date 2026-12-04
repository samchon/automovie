import { test_engine_geometry_subdivision_limit_solve as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_subdivision_limit_solve.test";

/**
 * `solveSubdivisionLimit` inverts a limit stencil for the controls whose limit
 * points meet the targets, capped at 2 000 updates, and reports the error of
 * the controls it actually returns.
 *
 * Fixture: two vertices whose limit is the symmetric average with weights
 * 0.50025 and 0.49975, targets (1, 2, -3) and (-1, -2, 3). The targets lie on
 * the slow eigenvector (eigenvalue 0.0005), so after the 2 001 Richardson terms
 * the controls are (1 - (1 - 0.0005)^2001) / 0.0005 times the targets.
 *
 * Scenarios:
 *
 * 1. The cap leaves the solve unconverged (error above 1e-4); the reported error
 *    equals the worst residual of the returned controls within 1e-10; each
 *    control is the closed form within 1e-7; the targets stay unchanged.
 * 2. The identity stencil, and the same stencil with both controls held, return
 *    the targets exactly with zero error.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names capped iteration, returned-control residual, source preservation and identity or held controls.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the actual subdivision inverse on a stiff two-row stencil and identity controls, comparing its outputs and reported residual.
 * @evidence contracts/development/testing.md#independent-expectations The target pairs lie on the 0.0005 eigenvector. Summing the geometric Richardson series of 2001 terms fixes the returned controls and residual independently.
 */
export function test_engine_geometry_subdivision_limit_solve(): void {
  verify();
}
