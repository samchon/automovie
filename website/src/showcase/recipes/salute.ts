import type { ISceneRecipe } from "../catalog/stage";
import { gesture } from "./gesture";

export function salute(): ISceneRecipe {
  return gesture(
    "salute",
    { arrives: 0.35, lasts: 1, back: 0.38, passes: 1, cycle: 0.5, keep: 1 },
    { eye: { x: -0.9, y: 1.4, z: 3 }, target: { x: 0, y: 1.05, z: 0 } },
  );
}
