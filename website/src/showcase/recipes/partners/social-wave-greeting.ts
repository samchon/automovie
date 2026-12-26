import { AutoMovieMotionSign } from "@automovie/motions";

import { type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { look, pair, sideView, times } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: pair(1.8),
    statements: [
      stand("host"), stand("guest"), look("guest", frame("host", "head")),
      AutoMovieMotionSign.phrase({
        id: "greet", body: "host", from: START, side: "right", toward: frame("guest", "head"),
        signs: [
          { sign: "wave", times: times(0.42, 0.15, null, 2, 0.48) },
          { sign: "welcome", times: times(0.5, 0.8, 0.6) },
        ],
      }),
    ],
    camera: sideView, end: mark("greet/end", 0.2),
    events: [
      { id: "greet/shown0", label: "Raise a hand" },
      { id: "greet/shown1", label: "Welcome the visitor" },
    ],
    checks: ["Follow the eyes through the wave and both hands opening toward the visitor."],
  };
}
