import type { IAutoMoviePlantingDomain } from "@automovie/interface";

import { plantingRecipe } from "./softFixtures";

/** Build the leafless planting recipe used to isolate branch batching cost. */
export function leaflessPlantingRecipeFixture(): IAutoMoviePlantingDomain {
  return plantingRecipe({ budget: { maxBranches: 64, maxLeaves: 0 } });
}
