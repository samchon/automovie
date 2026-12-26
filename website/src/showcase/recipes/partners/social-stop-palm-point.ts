import { AutoMovieMotionSign } from "@automovie/motions";

import { type ISceneRecipe, START, mark, stand } from "../../catalog/stage";
import { point } from "./handling";
import { look, sign, times } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  const exit = point(-2, 1.5, 2.6);
  return {
    actors: [{ id: "marshal", x: 0, z: 0, facing: 0 }],
    statements: [
      stand("marshal"), sign("halt", "marshal", "stop", times(0.32, 0.72, null)),
      look("marshal", exit, mark("halt/leaves", -0.1)),
      AutoMovieMotionSign.point({
        id: "direct", body: "marshal", from: mark("halt/end"), side: "right",
        toward: exit, with: "index", arrives: 0.48, lasts: 0.95, back: 0.5,
        within: { aim: 4 }, stood: START,
      }),
    ],
    end: mark("direct/end", 0.25),
    events: [
      { id: "halt/shown", label: "Palm forward" },
      { id: "direct/stroke0", label: "Point to the exit" },
    ],
    checks: ["Check the open palm turning into an index point along the new sight line."],
  };
}
