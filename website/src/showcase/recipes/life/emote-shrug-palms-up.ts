import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "shrug", times(0.56, 0.69, 0.79),
    "Both palms turn up", "Shoulders drop",
    [
      "Check the shoulder rise on both sides.",
      "Follow the open palms and the answering tilt of the head.",
    ],
    { eye: { x: -0.45, y: 1.54, z: 2.3 }, target: { x: 0, y: 1.32, z: 0 } },
  );
}
