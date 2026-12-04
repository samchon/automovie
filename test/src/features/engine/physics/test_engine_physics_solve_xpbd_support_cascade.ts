import { test_engine_physics_solve_xpbd_support_cascade as verify } from "../../../../../packages/engine/src/internal/xpbd-support/test_engine_physics_solve_xpbd_support_cascade.test";

/**
 * The support cascade solves IHMC's weighted whole-body objective
 * (`AutoMovieEngineXpbdWorld.IObjective`) as IHMC builds it:
 *
 * 1. Rows: a normal row's unit impulse at (0.1, 0, 0.2) gives the force (0, 1, 0),
 *    no yaw moment about a centre of mass above the origin, and the moment
 *    about a desired centre of pressure at the origin, (-0.2, 0.1) in x and z,
 *    `x_cop J_fz + J_ty` and `y_cop J_fz - J_tx` up to sign
 *    (`CoPObjectiveCalculator.computeTask`); a tangential row there gives a yaw
 *    moment of 0.2 and no centre of pressure moment; a row on a body the
 *    command does not name gives none (`WrenchMatrixCalculator` l.269-281).
 * 2. The realized split: normal rows asked for 10 N s up with the centre of
 *    pressure at a point carry it whole with their centre of pressure there,
 *    each foot's share the least split of that moment balance: two feet at x =
 *    -0.1 and 0.1 with the point at x = 0.05 share 2.5 and 7.5, and with it on
 *    the edge x = 0.1, 0 and 10; four feet at (+-0.1, +-0.2) with the point at
 *    (0.05, 0.05) share 4.375, 3.125, 1.875 and 0.625, and with it on the edge
 *    x = 0.1, 5, 5, 0 and 0.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Identifies spatial row contributions and target pressure splits for two and four planted feet.
 * @evidence contracts/development/testing.md#behavioral-verification Builds normal, tangential and irrelevant-body rows, then solves for interior and edge pressure targets on both contact patterns.
 * @evidence contracts/development/testing.md#independent-expectations The lever arm gives the stated row moments. A 10 N·s command at x = 0.05 shares 2.5/7.5 between two feet, and the edge allocates 0/10.
 */
export function test_engine_physics_solve_xpbd_support_cascade(): void {
  verify();
}
