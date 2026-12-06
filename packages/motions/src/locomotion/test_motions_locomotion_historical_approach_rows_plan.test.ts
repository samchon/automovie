import { historicalLocomotionScenarios } from "../../../../tooling/test-runner/src/support/motions/locomotion/historicalLocomotionScenarios";

/**
 * Verify the three historical person-approach presets.
 *
 * Scenarios:
 * 1. The rows select the historical side, distance and tracking options.
 * 2. They retain the approach's arrival cue, footfalls and cuts.
 * 3. A world point is admitted by an ordinary approach. The three rows
 *    refuse it because they need a person.
 */
export async function test_motions_locomotion_historical_approach_rows_plan(): Promise<void> {
  return historicalLocomotionScenarios.test_motions_locomotion_historical_approach_rows_plan();
}
