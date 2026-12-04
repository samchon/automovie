import { test_engine_motion_catenary_line as verify } from "../../../../../packages/engine/src/motion/test_engine_motion_catenary_line.test";

/**
 * Pin an inextensible line read in arc metres.
 *
 * Scenarios:
 *
 * 1. Construct an inclined catenary of known radius from Routh's cosh.
 * 2. Reverse and scale it, and read the same distance after a different one.
 * 3. Check taut equality, the doubled fold and the short-span refusal.
 */
export function test_engine_motion_catenary_line(): void {
  verify();
}
