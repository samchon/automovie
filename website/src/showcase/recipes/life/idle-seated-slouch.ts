import { AutoMovieMotionExpression, AutoMovieMotionSign } from "@automovie/motions";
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
      sit(),
      AutoMovieMotionSign.give({
        id: "slouch", body, sign: "slump", side: "right", from: mark("sit/sits"),
        times: times(1.25, 2.3, 0.93),
      }),
      AutoMovieMotionExpression.blink({
        id: "blink", body, from: mark("slouch/shown", 0.34),
        blinks: { count: 2, gap: 1.2, close: 0.12, dwell: 0.12, open: 0.19 },
      }),
    ],
    end: mark("slouch/end", 0.32),
    events: [
      { id: "sit/sits", label: "Seated" },
      { id: "slouch/shown", label: "Shoulders droop" },
      { id: "blink/key1", label: "First blink" },
      { id: "slouch/leaves", label: "Straighten" },
    ],
    checks: [
      "Check that the pelvis stays on the chair during the slouch.",
      "Watch the slow blinks and the settling shoulders.",
    ],
    camera: { eye: { x: 1.7, y: 1.21, z: 1.85 }, target: { x: 0, y: 0.8, z: -0.18 } },
  };
}
