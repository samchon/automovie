import { type ISceneRecipe, mark, stand } from "../../catalog/stage";
import { sign, times } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [{ id: "guard", x: 0, z: 0, facing: 0 }],
    statements: [stand("guard"), sign("salute", "guard", "salute", times(0.35, 1, 0.38))],
    end: mark("salute/end", 0.25),
    events: [
      { id: "salute/shown", label: "Fingers at the brow" },
      { id: "salute/leaves", label: "Break the salute" },
      { id: "salute/end", label: "Return to attention" },
    ],
    checks: ["Inspect fingertip clearance at the temple and the straight wrist through the hold."],
  };
}
