import { test_engine_geometry_quadratic_factor as verify } from "../../../../../packages/engine/src/geometry/test_engine_geometry_quadratic_factor.test";

/**
 * `createQuadraticFactor` prepares sparse KKT solvers for the cone diagonals
 * of a conic program. Each returned solver owns its numerical factor.
 *
 * Fixture: minimize x0^2 + 4 x1^2 (diagonal 2, 8) subject to x0 + x1 = 3. Its
 * KKT system [[2, 0, 1], [0, 8, 1], [1, 1, -c]] against (0, 0, 3), with the
 * cone diagonal c, solves at c = 0 to x = (2.4, 0.6) with multiplier -4.8, and
 * at c = 1 to (12 / 13, 3 / 13, -24 / 13).
 *
 * Scenarios:
 *
 * 1. A prepared solver refuses a right-hand side with the wrong dimension.
 * 2. Two owners updated at c = 0 each solve to (2.4, 0.6, -4.8) within 1e-10, and
 *    overwriting a returned vector changes neither factor.
 * 3. Preparing a solver for c = 1 leaves both c = 0 solvers usable, and
 *    preparing another for c = 0 reproduces their solution.
 * 4. A 2048-variable chain x_i = x_{i+1}, each in [-10, 10], has a tree KKT graph,
 *    so its factor keeps at most 4 x 2048 nonzeros.
 * 5. `addQuadraticProduct` keeps exact sums: (1 + 2^-27)(1 - 2^-27) - 1 is -2^-54,
 *    2^1000 x 2^-1000 is 1, and MIN_VALUE x 1 stays MIN_VALUE.
 * 6. A mixed KKT factor refines distinct right-hand sides and stays usable
 *    after another factor changes the cone diagonal.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names setup refusal, owner isolation, sparse chain storage, exact product accumulation and refinement of distinct right-hand sides.
 * @evidence contracts/development/testing.md#behavioral-verification Updates and solves resident factors independently, modifies one returned vector, counts the chain factor's entries and evaluates hard products. Reuses a factor for alternating right-hand sides after updating the cone diagonal.
 * @evidence contracts/development/testing.md#independent-expectations The written solution vectors give the expected right-hand sides by multiplication with the original KKT matrices. The chain graph is a tree. Multiplying the conjugate factors gives the stated binomial remainder. The mixed fixture's tolerance requires refinement of its signed diagonal shift.
 */
export function test_engine_geometry_quadratic_factor(): void {
  verify();
}
