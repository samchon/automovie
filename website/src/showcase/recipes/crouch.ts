import { AutoMovieMotionKneel } from "@automovie/motions";

import { FLOOR, type ISceneRecipe, START, mark } from "../catalog/stage";

export function crouch(): ISceneRecipe {
  return {
    actors: [{ id: "scout", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionKneel.crouch({
        id: "dip", body: "scout", from: START, ground: FLOOR, low: "deep", braced: false, still: 0.3,
        seconds: { lowers: 1.25, holds: 0.85, rises: 1.1 },
      }),
    ],
    end: mark("dip/end", 0.35),
    camera: { eye: { x: 2.7, y: 1, z: 1.55 }, target: { x: 0, y: 0.85, z: 0 } },
  };
}
