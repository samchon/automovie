import { AutoMovieMotionReaction } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { actor, body } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      AutoMovieMotionReaction.give({
        id: "duck", body, from: START, how: "duck", way: { x: 0, z: 1 },
        share: 1, chestAngle: 0.5, side: "right",
        notices: 0.54, rises: 0.39, holds: 0.61, recovers: 0.73,
      }),
    ],
    end: mark("duck/end", 0.65),
    events: [
      { id: "duck/given", label: "Head below the threat" },
      { id: "duck/leaves", label: "Release" },
      { id: "duck/end", label: "Upright again" },
    ],
    checks: [
      "Compare the sinking hips with the forward fold.",
      "Watch the hands brace on the thighs while both feet stay down.",
    ],
    camera: { eye: { x: -1.9, y: 1.3, z: 2.3 }, target: { x: 0, y: 0.95, z: 0 } },
  };
}
