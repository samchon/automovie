import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "handOverFace", times(0.38, 1.38, 0.8),
    "Palm meets forehead", "Hand pulls away",
    [
      "Check that the palm stays against the brow as the head dips.",
      "Follow the fingers past the nose on the way down.",
    ],
    { eye: { x: -0.93, y: 1.56, z: 1.6 }, target: { x: 0, y: 1.45, z: 0 } },
  );
}
