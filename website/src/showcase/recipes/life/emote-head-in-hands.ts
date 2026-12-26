import { AutoMovieMotionSign } from "@automovie/motions";
import { type ISceneRecipe, mark } from "../../catalog/stage";
import { actor, body, times } from "./performer";
import { chair, sit } from "./furniture";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [actor],
    props: [
      chair(seed),
    ],
    statements: [
      sit(0.08),
      AutoMovieMotionSign.give({
        id: "cradle", body, sign: "headInHands", side: "right", from: mark("sit/sits", 0.35),
        times: times(0.92, 2.05, 0.99),
      }),
    ],
    end: mark("cradle/end", 0.32),
    events: [
      { id: "sit/sits", label: "Settle on the chair" },
      { id: "cradle/shown", label: "Temples in palms" },
      { id: "cradle/leaves", label: "Look up" },
    ],
    checks: [
      "Inspect the matching temple contacts with the elbows in front.",
      "Check that the feet stay down as the head comes up.",
    ],
    camera: { eye: { x: -0.85, y: 1.32, z: 1.77 }, target: { x: 0, y: 0.96, z: -0.19 } },
  };
}
