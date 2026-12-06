import { historicalLocomotionScenarios } from "../../../../tooling/test-runner/src/support/motions/locomotion/historicalLocomotionScenarios";

/**
 * Preserve the six historical named walking and running rows.
 *
 * Scenarios:
 * 1. The stroll, hurry, trudge and swagger schedule the same gait and
 *    footfall events as the original pace, stride and carriage presets.
 * 2. The jog and sprint select their original run paces and retain run cuts.
 * 3. The jog takes longer than the sprint along the same level route.
 *
 */
export async function test_motions_locomotion_historical_gait_rows_plan(): Promise<void> {
  return historicalLocomotionScenarios.test_motions_locomotion_historical_gait_rows_plan();
}
