import { sceneRecipeScenarios } from "../../../../tooling/test-runner/src/support/motions/scene/sceneRecipeScenarios";

/**
 * Pin the standing listener's authored answer to the cue that plays.
 *
 * Scenarios:
 *
 * 1. A full stance invites a look from the listener. The same event survives
 *    an exact cut and invites a look followed by a nod.
 * 2. A replacement stand synced to an earlier tape mark abandons the event.
 *    The tape's later line can still start an authored still response with
 *    planted feet and retained custody.
 * 3. Timing queries and held poses replay when read in reverse order.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the cue choices, exact and early cut outcomes and retained prop.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the public response recipe against an actual stand action or an authored cue track. Reads the placed segments, entered hand custody, ground support and prop frame.
 * @evidence contracts/development/testing.md#independent-expectations The one-second stand settles at its fixed half-second split. The replacement starts at the tape's 0.2 s mark and ends the first stand there. The line is authored at 0.7 s. The offset adds 0.05 s and a held rigid prop keeps its position relative to the displayed grip.
 */
export async function test_motions_scene_recipe_cues(): Promise<void> {
  return sceneRecipeScenarios.test_motions_scene_recipe_cues();
}
