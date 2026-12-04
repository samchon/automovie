import { test_motions_legged_invertebrate as verify } from "../../../../../packages/motions/src/legged/test_motions_legged_invertebrate.test";

/**
 * Pin the two alternating gait presets and their film clock.
 *
 * Scenarios:
 * 1. An insect and a spider alternate distinct support groups, with a
 *    half-stride handoff and each foot retained in rig order.
 * 2. The stride clock starts at the authored second and holds at both ends.
 * 3. The clock refuses zero frequency and an empty window.
 */
export function test_motions_legged_invertebrate(): void {
  verify();
}
