import type { ISceneRecipe } from "../../catalog/stage";
import { gesture, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return gesture(
    "coverEars", times(0.5, 1.41, 0.71),
    "Palms reach the ears", "Eyes reopen",
    [
      "Inspect both ears from the side for contact with the palms.",
      "Check that the eyes stay shut during the hold.",
    ],
    { eye: { x: -0.73, y: 1.61, z: 1.87 }, target: { x: 0, y: 1.43, z: 0 } },
    { eyeBlinkLeft: 1, eyeBlinkRight: 1, browDownLeft: 0.5, browDownRight: 0.5 },
  );
}
