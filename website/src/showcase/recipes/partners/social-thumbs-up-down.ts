import { AutoMovieMotionSign } from "@automovie/motions";

import { type ISceneRecipe, START, mark, stand } from "../../catalog/stage";
import { times } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [{ id: "judge", x: 0, z: 0, facing: 0 }],
    statements: [
      stand("judge"),
      AutoMovieMotionSign.phrase({
        id: "vote", body: "judge", side: "right", from: START,
        signs: [
          { sign: "thumbUp", times: times(0.45, 0.9, null) },
          { sign: "thumbDown", times: times(0.6, 0.7, null) },
          { sign: "shake", times: times(0.25, 0.08, 0.55, 1, 0.39) },
        ],
      }),
    ],
    end: mark("vote/end", 0.24),
    events: [
      { id: "vote/shown0", label: "Approve" },
      { id: "vote/shown1", label: "Reverse the decision" },
      { id: "vote/shown2", label: "Shake the head" },
    ],
    checks: ["Watch the thumb reverse direction while the fingers stay folded."],
  };
}
