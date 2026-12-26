import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "triumph", times(0.41, 0.68, 0.74, 3, 0.32),
    "Fists above the head", "Last cheer",
    [
      "Watch the fists pulse together above the lifted chest.",
      "Check the grin as the arms come down.",
    ],
    { eye: { x: 0.45, y: 1.25, z: 3.3 }, target: { x: 0, y: 1.18, z: 0 } },
  );
}
