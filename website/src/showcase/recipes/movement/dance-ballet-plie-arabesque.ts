import { AutoMovieMotionDance, AutoMovieMotionExercise } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  const rise = mark("plie/stood", 0.15);
  return {
    actors: [{ id: "dancer", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionDance.steps({
        id: "plie", body: "dancer", from: START, until: rise, by: "leg", lift: 0.05, air: 0.33,
        steps: [
          { name: "turnout", side: "left", at: 0.68, foot: { x: 0.08, turn: 42 }, rises: -0.08 },
          { name: "low", side: "right", at: 1.48, foot: { x: -0.08, turn: -42 }, rises: -0.32 },
        ],
        closes: 0.92,
      }),
      AutoMovieMotionExercise.exercise({
        id: "extend", body: "dancer", from: rise, side: "right", still: 0.26, count: 1, kind: "arabesque",
      }),
    ],
    end: mark("extend/end", 0.36),
    events: [
      { id: "plie/low", label: "Deep bend in turnout" },
      { id: "plie/stood", label: "Rise" },
      { id: "extend/effort1", label: "Back leg extends" },
      { id: "extend/back1", label: "Lower the leg" },
    ],
    checks: ["Check knees follow the toes through the bend.", "Inspect the line from reaching hand to lifted foot."],
    camera: { eye: { x: 3.37, y: 1.17, z: 1.55 }, target: { x: 0, y: 0.9, z: 0 } },
  };
}
