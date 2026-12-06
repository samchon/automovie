import { sceneRecipeScenarios } from "../../../../tooling/test-runner/src/support/motions/scene/sceneRecipeScenarios";

/**
 * Pin the canine partner recipe's cue and its fitted lead requirement.
 *
 * Scenarios:
 *
 * 1. The handler approaches the stock dog's fitted lead at the tape cue.
 * 2. The same beat refuses a bare dog with the site absent.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the approach-only choice and missing tack.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the recipe with fitted and bare instances of the stock dog.
 * @evidence contracts/development/testing.md#independent-expectations The tape mark and offset determine the approach start. The dog producer declares a lead only when the collar is fitted.
 */
export async function test_motions_scene_recipe_dog_partner(): Promise<void> {
  return sceneRecipeScenarios.test_motions_scene_recipe_dog_partner();
}
