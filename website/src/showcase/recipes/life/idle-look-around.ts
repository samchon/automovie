import { AutoMovieMotionAttention, AutoMovieMotionExpression } from "@automovie/motions";
import { type ISceneRecipe, START, mark, stand } from "../../catalog/stage";
import { actor, body, offset } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      stand(body),
      AutoMovieMotionAttention.attend({
        id: "left", from: START, body, toward: offset({ type: "world" }, 2.8, 1.81, 2.25),
        arrives: 0.24, follows: 0.48, lasts: 0.76,
      }),
      AutoMovieMotionExpression.blink({
        id: "blink", from: mark("left/end"), body,
        blinks: { count: 1, gap: 0, close: 0.08, dwell: 0.04, open: 0.13 },
      }),
      AutoMovieMotionAttention.attend({
        id: "right", from: mark("left/end"), body, toward: offset({ type: "world" }, -3.4, 1.28, 2.8),
        arrives: 0.32, follows: 0.65, lasts: 1.14,
      }),
    ],
    end: mark("right/end", 0.32),
    events: [
      { id: "left/turned", label: "First look" },
      { id: "blink/key1", label: "Blink" },
      { id: "right/arrival", label: "Eyes find the second mark" },
      { id: "right/turned", label: "Head catches up" },
    ],
    checks: [
      "Check the lead of the eyes on the change of direction.",
      "Look for a short blink between the two glances.",
    ],
    camera: { eye: { x: 0.15, y: 1.6, z: 1.49 }, target: { x: 0, y: 1.5, z: 0 } },
  };
}
