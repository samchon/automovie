import { AutoMovieMotionKneel } from "@automovie/motions";

import { FLOOR, type ISceneRecipe, START, mark } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "gardener", x: 0, z: 0.2, facing: 0 }],
    statements: [
      AutoMovieMotionKneel.kneel({
        id: "kneel", body: "gardener", from: START, side: "left", on: "one",
        ground: FLOOR, braced: true, rises: true, leans: 14,
        seconds: { step: 0.6, lower: 0.82, settle: 0.4, hold: 0.95 },
      }),
    ],
    end: mark("kneel/end", 0.3),
    events: [
      { id: "kneel/back", label: "Left toes plant" },
      { id: "kneel/down", label: "Left knee lands" },
      { id: "kneel/settled", label: "Brace on the thigh" },
      { id: "kneel/rest", label: "Feet together" },
    ],
    checks: ["Check the right sole through the step back.", "Watch the knee take weight and peel away on recovery."],
  };
}
