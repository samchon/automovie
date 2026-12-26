import { AutoMovieMotionFloor } from "@automovie/motions";

import { START, mark, place, type ISceneRecipe } from "../../catalog/stage";
import { MAT, MAT_HEIGHT, mat } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  const ground = { type: "offset", from: MAT, by: place(0, 0, 0.38).place } as const;
  const sit = mark("back/supine", 1);
  const front = mark("rise/stands", 0.4);
  return {
    actors: [{ id: "mover", x: 0, y: MAT_HEIGHT, z: 0, facing: 0 }],
    props: [mat(seed, 0, -0.38, 3.2)],
    statements: [
      AutoMovieMotionFloor.down({ id: "back", body: "mover", from: START, until: sit, ground, onto: "back" }),
      AutoMovieMotionFloor.up({ id: "rise", body: "mover", from: sit, until: front, ground, off: "back", stood: START }),
      AutoMovieMotionFloor.down({ id: "front", body: "mover", from: front, ground, onto: "front" }),
    ],
    end: mark("front/prone", 0.95),
    events: [
      { id: "back/seated", label: "Sit on the mat" },
      { id: "back/supine", label: "Lie face up" },
      { id: "rise/stands", label: "Recover" },
      { id: "front/plank", label: "Hands and toes" },
      { id: "front/prone", label: "Lie face down" },
    ],
    checks: ["Inspect back and head support in the first hold.", "Check the chest and abdomen meet the mat in the second."],
    camera: { eye: { x: 3.9, y: 1.3, z: 0.9 }, target: { x: 0, y: 0.76, z: -0.35 } },
  };
}
