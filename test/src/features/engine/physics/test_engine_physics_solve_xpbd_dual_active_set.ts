import { test_engine_physics_solve_xpbd_dual_active_set as verify } from "../../../../../packages/engine/src/physics/test_engine_physics_solve_xpbd_dual_active_set.test";

/**
 * Pin the diagonal quadratic minimum and the preferred active rows.
 *
 * Scenarios:
 *
 * 1. Sparse equalities and inequalities yield the same unique minimum in
 *    either activation order. A preferred row changes the active row order.
 * 2. A preferred inequality is dropped when it becomes slack at the minimum.
 * 3. Conflicting dependent equalities and opposing inequalities refuse.
 */
export function test_engine_physics_solve_xpbd_dual_active_set(): void {
  verify();
}
