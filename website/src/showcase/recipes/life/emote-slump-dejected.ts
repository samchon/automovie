import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "slumpDeep", times(1.6, 1.75, 1.25),
    "Lowest point", "First breath in",
    [
      "Follow the chin toward the chest as both shoulders sink.",
      "Watch for a gradual recovery without a step.",
    ],
    { eye: { x: 1.5, y: 1.42, z: 1.6 }, target: { x: 0, y: 1.31, z: 0 } },
  );
}
