import { AutoMovieMotionDance } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { actor, body } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      AutoMovieMotionDance.sway({
        id: "shift", body, from: START, opens: 0.76, seconds: 1.38, count: 4,
        aside: 0.075, sinks: 0.018,
      }),
    ],
    end: mark("shift/stood", 0.32),
    events: [
      { id: "shift/beat1", label: "First transfer" },
      { id: "shift/beat2", label: "Opposite hip" },
      { id: "shift/stood", label: "Centre" },
    ],
    checks: [
      "Watch the pelvis pass from foot to foot.",
      "Check for drift at the heel and toe of each planted foot.",
    ],
    camera: { eye: { x: 0.25, y: 1, z: 3.12 }, target: { x: 0, y: 0.87, z: 0 } },
  };
}
