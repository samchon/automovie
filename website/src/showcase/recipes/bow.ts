import { AutoMovieMotionBow } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../catalog/stage";

export function bow(): ISceneRecipe {
  return {
    actors: [{ id: "host", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionBow.bow({
        id: "bow", body: "host", from: START,
        still: 0.45, lowers: 1.05, stays: 0.9, rises: 1.15, degrees: 35, tolerance: 0.5,
      }),
    ],
    end: mark("bow/end", 0.4),
    camera: { eye: { x: 2.65, y: 1.1, z: 1.2 }, target: { x: 0, y: 0.9, z: 0.15 } },
  };
}
