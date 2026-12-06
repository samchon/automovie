import { sceneRecipeScenarios } from "../../../../tooling/test-runner/src/support/motions/scene/sceneRecipeScenarios";

/**
 * Pin the household recipe's disposal and the next act's free hand.
 *
 * Scenarios:
 *
 * 1. Take a staged kitchen vessel and move it to a world mark. The hand
 *    keeps it through the approach, then releases it for the next action.
 * 2. A named receptacle without the requested socket refuses the alternate
 *    destination.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the placement event, the subsequent custody and the missing destination case.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the public household recipe on a stored body and a reachable rigid vessel. Reads its played cues, the outgoing hand and the displayed prop.
 * @evidence contracts/development/testing.md#independent-expectations The prop's origin must reach the authored mark within the public 10 mm placement bound, remain there after release, and the hand finishes opening 0.2 s after placement.
 */
export async function test_motions_scene_recipe_deposit(): Promise<void> {
  return sceneRecipeScenarios.test_motions_scene_recipe_deposit();
}
