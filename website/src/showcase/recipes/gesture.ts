import { AutoMovieMotionSign } from "@automovie/motions";

import { type ISceneRecipe, START, mark, stand } from "../catalog/stage";

/** One standing person who gives one sign and returns to the opening pose. */
export function gesture(
  action: AutoMovieMotionSign.IPhrase.ISaid & { readonly sign: "triumph" | "salute" | "shrug" },
  camera: ISceneRecipe["camera"],
): ISceneRecipe {
  return {
    actors: [{ id: "performer", x: 0, z: 0, facing: 0 }],
    statements: [
      stand("performer"),
      AutoMovieMotionSign.give({
        ...action, id: "sign", from: mark("start", 0.3), stood: START, body: "performer", side: "right",
      }),
    ],
    end: mark("sign/end", 0.3),
    camera,
  };
}
