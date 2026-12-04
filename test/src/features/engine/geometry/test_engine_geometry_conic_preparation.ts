import { test_engine_geometry_conic_preparation as verify } from "../../../../../packages/engine/test/integration/test_engine_geometry_conic_preparation";

/**
 * `AutoMovieEngineViewSectionField.prepare` prepares a section field from four
 * station values and shoulders (each with its first two derivatives) without
 * changing it from the generic composition `AutoMovieEngineViewConic` offers.
 *
 * Fixtures: extents (3, 2, 3, 2) times a scale (0.001, 1 or 1000) with
 * shoulders sqrt 2 - 1 (an exact ellipse), and extents (3, 2, 4, 1) with
 * shoulders 0.2, 0.4, 0.6, 0.3 and derivatives 0.01 and -0.02 (asymmetric, with
 * active G2 ends); each extent v has derivatives v / 5 and -v / 7.
 *
 * Scenarios:
 *
 * 1. The prepared source and geometry equal those of the generic composition
 *    (`prepareGeometry` over `curvatures`, then `primal`) in every number, and
 *    the asymmetric case has at least one active G2 end.
 * 2. Every preparation reads at 0, 0.13, pi / 4, pi / 2, -0.17 and 2 pi + 0.13;
 *    the ellipse's radial reading there equals the independent implicit
 *    ellipse's within 1e-7 times the scale plus 256 epsilon of its size.
 * 3. Two preparations share no output record; a copy whose quarter extents are
 *    overwritten is refused by `read` (a failure record).
 * 4. A callback's original thrown value (an Error, or undefined) passes through
 *    `AutoMovieEngineConicPreparation.curvatures` unchanged; a nonpositive shared
 *    curvature is refused before any end arithmetic; equal own and shared
 *    curvature create no replacement end; the second end is evaluated (four
 *    divisions) before the first end's refusal "quarter 0: G2 conic end needs"
 *    is reported.
 * 5. Empty and malformed stations, shoulders 0 and 1, and unrepresentable
 *    curvature arithmetic (extents 1e308 and 1e-308) are refused.
 * 6. One preparation of the unit ellipse and of the asymmetric case calls the
 *    endpoint curvature formula (`AutoMovieEngineConicArcField.curvature`) at
 *    least once and at most eight times, the four quarters' own ends, read by
 *    V8's precise coverage in this process.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the generic composition comparison, implicit ellipse, ownership, end failure order and curvature-work budget.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the section field readers and generic conic constructors, captures propagated callback failures and observes the endpoint curvature call count with V8 coverage.
 * @evidence contracts/development/testing.md#independent-expectations The implicit ellipse supplies independent radius checks. Four quarter arcs have eight endpoints, which bounds one curvature computation per end. Equal own and shared curvature requires no replacement.
 */
export function test_engine_geometry_conic_preparation(): Promise<void> {
  return verify();
}
