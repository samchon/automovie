import { terrainScenarios } from "../../../../tooling/test-runner/src/support/motions/terrain/terrainScenarios";

/**
 * Verify the historical support action and its two surface rows.
 *
 * Scenarios:
 * 1. A floor stance keeps both feet bearing through its authored arrival.
 *    An otherwise identical sequence with no stances refuses.
 * 2. Scrambling onto a low table frees the hands before both feet finish
 *    on the table at `stance3`.
 * 3. Sliding off a table transfers bearing from the seat to the floor.
 *    Both rows require the surface their contacts name.
 */
export async function test_motions_terrain_historical_support_rows_plan(): Promise<void> {
  return terrainScenarios.test_motions_terrain_historical_support_rows_plan();
}
