import { AutoMovieMotionExercise } from "@automovie/motions";

import { START, mark, place, type ISceneRecipe } from "../../catalog/stage";
import { MAT, MAT_HEIGHT, mat } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  const row = [
    { kind: "plank", x: -2.5 }, { kind: "sidePlank", x: -1.25 }, { kind: "crunch", x: 0 },
    { kind: "sitUp", x: 1.25 }, { kind: "gluteBridge", x: 2.5 },
  ] as const;
  return {
    actors: row.map(({ kind, x }) => ({ id: kind + "Mover", x, y: MAT_HEIGHT, z: 0.24, facing: 0 })),
    props: [mat(seed, 0, -0.33, 3.35, 6.3)],
    statements: [
      ...row.map(({ kind, x }) => AutoMovieMotionExercise.exercise({
        id: kind, kind, from: START, body: kind + "Mover", side: "left", still: 0.4, count: 1,
        ground: { type: "offset", from: MAT, by: place(x, 0, 0.57).place },
      })),
    ],
    end: mark("sitUp/end", 1.3),
    events: [
      { id: "plank/plank", label: "Straight support" },
      { id: "sidePlank/sided", label: "Turn onto one arm" },
      { id: "crunch/curl1", label: "Shoulders rise" },
      { id: "sitUp/up1", label: "Sit upright" },
      { id: "gluteBridge/bridge1", label: "Hips rise" },
    ],
    checks: ["Compare shoulder support between the two planks.", "Inspect which parts of the back stay on the mat in each lift."],
    camera: { eye: { x: 1.22, y: 4.55, z: 6.17 }, target: { x: 0, y: 0.43, z: -0.26 } },
  };
}
