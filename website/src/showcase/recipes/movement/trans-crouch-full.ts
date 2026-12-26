import { AutoMovieMotionKneel } from "@automovie/motions";

import { FLOOR, type ISceneRecipe, START, mark } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "scout", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionKneel.crouch({
        id: "dip", body: "scout", from: START, ground: FLOOR, low: "deep", braced: false,
        seconds: { lowers: 1.25, holds: 0.85, rises: 1.1 },
      }),
    ],
    end: mark("dip/end", 0.35),
    events: [
      { id: "dip/still", label: "Weight forward" },
      { id: "dip/lowest", label: "Full depth" },
      { id: "dip/kept", label: "Start rising" },
      { id: "dip/stood", label: "Heels down" },
    ],
    checks: ["Track both toe pads through the heel lift.", "Inspect the calf and thigh folds at full depth."],
    camera: { eye: { x: 2.7, y: 1, z: 1.55 }, target: { x: 0, y: 0.85, z: 0 } },
  };
}
