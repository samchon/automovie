import { AutoMovieMotionFloor } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { MAT, MAT_HEIGHT, mat } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  const rise = mark("lower/fours", 0.7);
  return {
    actors: [{ id: "mover", x: 0, y: MAT_HEIGHT, z: 0, facing: 0 }],
    props: [mat(seed)],
    statements: [
      AutoMovieMotionFloor.down({
        id: "lower", from: START, until: rise, body: "mover", onto: "fours", ground: MAT,
      }),
      AutoMovieMotionFloor.up({
        id: "rise", from: rise, body: "mover", off: "fours", stood: START, ground: MAT,
      }),
    ],
    end: mark("rise/end", 0.4),
    events: [
      { id: "lower/fours", label: "Palms and knees down" },
      { id: "rise/stepped", label: "First foot under the hips" },
      { id: "rise/tips", label: "Transfer to the feet" },
      { id: "rise/stands", label: "Stand tall" },
    ],
    checks: ["Watch palm pressure as the feet tuck in.", "Inspect knee and toe clearance against the mat."],
    camera: { eye: { x: 2.9, y: 0.95, z: 1.4 }, target: { x: 0, y: 0.82, z: 0 } },
  };
}
