import { AutoMovieMotionDance } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "lookout", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionDance.steps({
        id: "turn", body: "lookout", from: START, by: "scene", air: 0.32, lift: 0.06,
        steps: [
          { name: "open", at: 0.62, side: "left", foot: { turn: 75 }, ball: true },
          { name: "quarter", at: 1.13, side: "right", foot: { turn: 105 } },
          { name: "continue", at: 1.9, side: "left", foot: { turn: 180 }, ball: true },
          { name: "half", at: 2.42, side: "right", foot: { turn: 180 } },
        ],
      }),
    ],
    end: mark("turn/stood", 0.4),
    events: [
      { id: "turn/open", label: "First pivot" },
      { id: "turn/quarter", label: "Quarter turn" },
      { id: "turn/half", label: "Face back" },
      { id: "turn/stood", label: "Both heels down" },
    ],
    checks: ["Follow each supporting toe pad while the other foot comes around.", "Inspect ankle clearance on the second turn."],
  };
}
