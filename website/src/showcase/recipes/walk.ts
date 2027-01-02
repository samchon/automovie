import { AutoMovieMotionWalk } from "@automovie/motions";

import { FLOOR, type ISceneRecipe, START, mark } from "../catalog/stage";

export function walk(): ISceneRecipe {
  return {
    actors: [{ id: "walker", x: 0, z: -0.9, facing: 0 }],
    statements: [
      AutoMovieMotionWalk.flat({
        id: "walk",
        body: "walker",
        from: START,
        distance: 1.7,
        steps: 4,
        duration: 2.6,
        first: "left",
        support: FLOOR,
        lift: 0.055,
      }),
    ],
    end: mark("walk/settled", 0.4),
    camera: { eye: { x: 3.4, y: 1.25, z: 1.2 }, target: { x: 0, y: 0.9, z: 0 } },
  };
}
