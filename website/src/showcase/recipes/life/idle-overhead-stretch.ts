import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "stretch", times(0.72, 1.42, 1.04, 0.5, 2.3),
    "Fingers interlace", "Begin to lower",
    [
      "Follow the hands from the chest to overhead.",
      "Check the arch in the back while the heels stay down.",
    ],
    { eye: { x: 1.28, y: 1.33, z: 3.05 }, target: { x: 0, y: 1.09, z: 0 } },
  );
}
