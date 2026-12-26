import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "pumpFist", times(0.46, 0.28, 0.72, 1, 0.56),
    "Raise a fist", "Elbow rebounds",
    [
      "Trace one downbeat and rebound of the right fist.",
      "Check the opposite arm stays low through the grin.",
    ],
    { eye: { x: -0.9, y: 1.45, z: 2.13 }, target: { x: 0, y: 1.37, z: 0 } },
  );
}
