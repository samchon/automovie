import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "rage", times(0.3, 0.54, 0.89, 4, 0.23),
    "Fists close", "Shaking stops",
    [
      "Compare the fists during each short shake.",
      "Look for the shoulders to release as the brow softens.",
    ],
    { eye: { x: -0.81, y: 1.15, z: 2.29 }, target: { x: 0, y: 1.23, z: 0 } },
  );
}
