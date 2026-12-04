import { test_motions_sport_court_handling_plan as verify } from "../../../../../packages/motions/src/sport/test_motions_sport_court_handling_plan.test";

/** Court possession requires a portable ball, and paired dunk hands target distinct rim sites. */
export function test_motions_sport_court_handling_plan(): Promise<void> {
  return verify();
}
