import { sceneRecipeScenarios } from "../../../../tooling/test-runner/src/support/motions/scene/sceneRecipeScenarios";

/**
 * Pin the planted look and travelling glance to the same authored cue.
 *
 * Scenarios:
 *
 * 1. A planted look emits a gaze event when cued.
 * 2. A walking glance layers the head on gait without taking its footfalls.
 * 3. A willed look directly behind the performer refuses without a stimulus.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names both body choices and the rear-target refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Places the public look-back recipe and inspects the base action and head overlay on the film clock.
 * @evidence contracts/development/testing.md#independent-expectations The cue adds its stated offset. The eyes find the target and the gait independently keeps its footfalls. Directly behind is outside the sixty-degree willed field.
 */
export async function test_motions_scene_recipe_look_back(): Promise<void> {
  return sceneRecipeScenarios.test_motions_scene_recipe_look_back();
}
