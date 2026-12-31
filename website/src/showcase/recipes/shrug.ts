import type { ISceneRecipe } from "../catalog/stage";
import { gesture } from "./gesture";

export function shrug(): ISceneRecipe {
  return gesture(
    {
      sign: "shrug",
      times: { arrives: 0.56, lasts: 0.69, back: 0.79, passes: 0, cycle: 0, keep: 1, overlap: 0 },
    },
    { eye: { x: -0.45, y: 1.54, z: 2.3 }, target: { x: 0, y: 1.32, z: 0 } },
  );
}
