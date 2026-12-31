import type { ISceneRecipe } from "../catalog/stage";
import { gesture } from "./gesture";

export function cheer(): ISceneRecipe {
  return gesture(
    {
      sign: "triumph",
      times: { arrives: 0.41, lasts: 0.68, back: 0.74, passes: 3, cycle: 0.32, keep: 0.8, overlap: 0.2 },
    },
    { eye: { x: 0.45, y: 1.25, z: 3.3 }, target: { x: 0, y: 1.18, z: 0 } },
  );
}
