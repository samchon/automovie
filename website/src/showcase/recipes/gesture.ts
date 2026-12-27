import { AutoMovieMotionSign } from "@automovie/motions";

import { type ISceneRecipe, START, mark, stand } from "../catalog/stage";

/** One standing person who gives one sign and returns to the opening pose. */
export function gesture(
  sign: AutoMovieMotionSign.Name,
  times: AutoMovieMotionSign.IResolvedTimes,
  camera: ISceneRecipe["camera"],
): ISceneRecipe {
  return {
    actors: [{ id: "performer", x: 0, z: 0, facing: 0 }],
    statements: [
      stand("performer"),
      AutoMovieMotionSign.give({
        id: "sign", from: mark("start", 0.3), stood: START, body: "performer", sign, side: "right", times,
      }),
    ],
    end: mark("sign/end", 0.3),
    camera,
  };
}
