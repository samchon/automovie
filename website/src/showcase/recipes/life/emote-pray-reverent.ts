import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "pray", times(0.94, 1.96, 1.02),
    "Hands meet", "Pause ends",
    [
      "Look at the clasp as the head bows.",
      "Watch the eyelids during the pause.",
    ],
    { eye: { x: 0.92, y: 1.6, z: 1.79 }, target: { x: 0, y: 1.39, z: 0 } },
  );
}
