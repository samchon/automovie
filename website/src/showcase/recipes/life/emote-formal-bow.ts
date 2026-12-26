import { AutoMovieMotionBow } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { actor, body } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      AutoMovieMotionBow.bow({
        id: "bow", body, from: START,
        still: 0.45, lowers: 1.05, stays: 0.9, rises: 1.15, degrees: 35, tolerance: 0.5,
      }),
    ],
    end: mark("bow/end", 0.4),
    events: [
      { id: "bow/low", label: "Deepest bow" },
      { id: "bow/left", label: "Begin rising" },
      { id: "bow/risen", label: "Upright" },
    ],
    checks: [
      "Watch the hips move back as the chest inclines.",
      "Check both soles through the pause and the rise.",
    ],
    camera: { eye: { x: 2.65, y: 1.1, z: 1.2 }, target: { x: 0, y: 0.9, z: 0.15 } },
  };
}
