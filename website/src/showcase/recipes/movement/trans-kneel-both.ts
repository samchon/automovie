import { AutoMovieMotionKneel } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";
import { MAT, MAT_HEIGHT, mat } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "student", x: 0, y: MAT_HEIGHT, z: 0, facing: 0 }],
    props: [mat(seed)],
    statements: [
      AutoMovieMotionKneel.kneel({
        id: "settle", body: "student", from: START, side: "right", on: "both", ground: MAT,
        braced: false, rises: true, seconds: { step: 0.6, lower: 0.84, settle: 0.52, hold: 1.1 },
      }),
    ],
    end: mark("settle/rest", 0.45),
    events: [
      { id: "settle/down", label: "Right knee meets the mat" },
      { id: "settle/second", label: "Left knee follows" },
      { id: "settle/kept", label: "Hold upright" },
      { id: "settle/rest", label: "Return to standing" },
    ],
    checks: ["Trace the weight transfer between knees.", "Inspect the toes and insteps as both legs fold."],
  };
}
