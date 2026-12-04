import { test_motions_compose_human_timing as verify } from "../../../../../packages/motions/src/internal/authored-motion-timing/test_motions_compose_human_timing.test";

/**
 * Check how a declared span contributes seconds to an action phrase.
 *
 * Scenarios:
 *
 * 1. Read a beat, a scaled beat, free-space travel, travel to a measured target,
 *    and sourced seconds from their selected timing laws.
 * 2. Read saved string and object forms.
 * 3. Refuse a scaled pause outside its interval and explicit seconds with a blank
 *    source.
 */
export function test_motions_compose_human_timing(): void {
  verify();
}
