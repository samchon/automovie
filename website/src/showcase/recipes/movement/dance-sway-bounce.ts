import { AutoMovieMotionDance } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";
import { pulse } from "./performance";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "dancer", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionDance.sway({
        id: "bounce", body: "dancer", from: START, opens: 0.65, seconds: 0.55,
        count: 6, aside: 0.075, sinks: 0.082,
      }),
      pulse("dancer", mark("bounce/beat1"), 0.55, 5),
    ],
    end: mark("bounce/stood", 0.2),
    events: [
      { id: "bounce/beat1", label: "Left dip" },
      { id: "bounce/up1", label: "Rise through centre" },
      { id: "bounce/beat2", label: "Right dip" },
      { id: "bounce/stood", label: "Resolve" },
    ],
    checks: ["Compare the vertical bounce with the lateral hip shift.", "Check the soles stay planted on both sides."],
  };
}
