import { AutoMovieMotionExercise, AutoMovieMotionStance } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";
import { MAT, MAT_HEIGHT, mat } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  const step = mark("mountain/settled", 1.05);
  const flow = mark("warrior/over", 0.9);
  return {
    actors: [{ id: "student", x: 0, y: MAT_HEIGHT, z: 0, facing: 0 }],
    props: [mat(seed, 0, 0, 3)],
    statements: [
      AutoMovieMotionExercise.exercise({
        id: "mountain", kind: "mountainPose", from: START, until: step,
        body: "student", side: "left", still: 0.32, ground: MAT,
      }),
      AutoMovieMotionStance.step({
        id: "warrior", from: step, until: flow, body: "student", side: "left",
        to: { z: 0.51 }, still: 0.25, loads: 0.76, swings: 0.7, bears: 1.2, sinks: 0.15,
      }),
      AutoMovieMotionExercise.exercise({
        id: "sun", kind: "sunSalutation", body: "student", side: "right",
        from: flow, count: 1, still: 0.47, ground: MAT, stood: START,
      }),
    ],
    end: mark("sun/end", 0.5),
    events: [
      { id: "mountain/settled", label: "Mountain pose" },
      { id: "warrior/over", label: "Forward stance" },
      { id: "sun/raised", label: "Arms rise" },
      { id: "sun/lowered", label: "Lower toward the mat" },
      { id: "sun/downward", label: "Hips high" },
      { id: "sun/reached", label: "Reach up" },
    ],
    checks: ["Follow the change from sole support to hands and toes.", "Inspect the return step and shoulder range."],
  };
}
