import { AutoMovieMotionReaction } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { actor, body } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      AutoMovieMotionReaction.give({
        id: "flinch", body, from: START, how: "flinch", way: { x: 0, z: -1 },
        share: 1, chestAngle: 0.5, side: "right",
        notices: 0.72, rises: 0.21, holds: 0.24, recovers: 0.78,
      }),
    ],
    end: mark("flinch/end", 0.65),
    events: [
      { id: "flinch/given", label: "Guard up" },
      { id: "flinch/leaves", label: "Release" },
      { id: "flinch/end", label: "Upright again" },
    ],
    checks: [
      "Look for a short recoil over planted feet.",
      "Check the fists stop in front of the cheeks and the eyes widen.",
    ],
    camera: { eye: { x: -1.9, y: 1.3, z: 2.3 }, target: { x: 0, y: 0.95, z: 0 } },
  };
}
