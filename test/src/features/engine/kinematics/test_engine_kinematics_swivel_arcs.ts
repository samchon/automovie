import { test_engine_kinematics_swivel_arcs as verify } from "../../../../../packages/engine/src/kinematics/test_engine_kinematics_swivel_arcs.test";

/**
 * `AutoMovieEngineSwivelArcs` reads sinusoids a + b cos s + c sin s of a swivel
 * s (degrees): the exact fit from three values, the arc above a margin, the
 * least swivel and value, the roots, and unions of arcs over one turn with
 * their coverage, nearest outside swivel, complement and holding arc.
 *
 * Fixture: the union M of the arcs [350, 370] and [5, 20], which merges into
 * [-355, -340], [-10, 20], [350, 380] and [710, 730].
 *
 * Scenarios:
 *
 * 1. Values 3, 1, -1 at 0, 90, 180 fit 1 + 2 cos s; scaling by 2 and combining f
 *    once with g twice act on each coefficient.
 * 2. The sinusoid cos s exceeds 0.5 on [-60, 60], -2 everywhere, 1 nowhere.
 * 3. The sinusoid sin s is least at -90, a constant nowhere; cos s over [-30, 30]
 *    is at least cos 30, over [90, 270] and over a whole turn at least -1.
 * 4. The sinusoid cos s vanishes at 270 and 90; 1 + cos s only at 180; 2 + cos s
 *    and a constant never.
 * 5. Union M as above; [0, 10] and [10, 20] touch and merge; [0, 200] with [190,
 *    370] is every swivel. A 512-degree interval starting three binary64 steps
 *    below 2^62 also covers every swivel.
 * 6. M covers [355, 365] and [715, 718], not [25, 30]; every swivel covers all.
 * 7. Nearest outside M: 0 to -10, 15 to 20, 100 stays; none outside every swivel.
 * 8. Complement of M is [20, 350]; of none, [0, 360]; of every swivel, none; of
 *    [100, 200], [200, 460].
 * 9. [10, 20] holds 375 as [370, 380] and not 25.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers fitted periodic sinusoids, margin and root cases, large lifted turns and interval union and complement queries.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the swivel arc owner with literal sinusoid coefficients and intervals, then uses its merged arcs for nearest, covers, complement and holding queries.
 * @evidence contracts/development/testing.md#independent-expectations At 0, 90 and 180 degrees the written sinusoid gives the known three values. Cosine crosses 0.5 at 60 degrees and zero at 90 and 270. Explicit lifted interval endpoints and complements fix the coverage cases.
 */
export function test_engine_kinematics_swivel_arcs(): void {
  verify();
}
