import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "hideFace", times(0.67, 1.8, 0.9),
    "Cheeks covered", "Hands part",
    [
      "Check each palm against its own cheek.",
      "Watch the head come up as the hands lower.",
    ],
    { eye: { x: 0.54, y: 1.46, z: 1.68 }, target: { x: 0, y: 1.4, z: 0 } },
  );
}
