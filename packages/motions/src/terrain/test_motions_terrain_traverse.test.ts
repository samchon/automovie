import { terrainScenarios } from "../../../../tooling/test-runner/src/support/motions/terrain/terrainScenarios";

/**
 * Authored terrain contacts keep their cue, attitude and support in the take.
 *
 * Scenarios:
 *
 * 1. Uphill slope, downhill ramp, rough ground, a curb and stepping stones
 *    bind distinct landing frames. Ice replaces the first swing with bearing.
 * 2. Footfalls land at 0.5 s and 1.25 s. The terminal cut opens at 1.25 s
 *    and the plants hold to 1.75 s. Each take passes the public verdicts.
 * 3. A slide with a raised endpoint and a zero hold refuse beside the
 *    admitted ice row. A steeper uphill row refuses at the second footfall
 *    when the planted stance would exceed unloaded ankle flexion.
 */
export async function test_motions_terrain_traverse(): Promise<void> {
  return terrainScenarios.test_motions_terrain_traverse();
}
