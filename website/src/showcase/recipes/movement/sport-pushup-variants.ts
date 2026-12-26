import { AutoMovieArchetypeBench } from "@automovie/archetypes";
import { AutoMovieMotionExercise } from "@automovie/motions";

import { type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { MAT, MAT_HEIGHT, mat } from "./equipment";

export function recipe(seed: number): ISceneRecipe {
  const floor = [
    { kind: "pushUp", x: -1.7 }, { kind: "widePushUp", x: 0 }, { kind: "pikePushUp", x: 1.7 },
  ] as const;
  const raised = [
    { kind: "inclinePushUp", x: -1.7, bench: -1 },
    { kind: "declinePushUp", x: 0, bench: -2.05 },
    { kind: "benchDip", x: 1.7, bench: -1.76 },
  ] as const;
  return {
    actors: [
      ...floor.map(({ kind, x }) => ({ id: kind + "Mover", x, y: MAT_HEIGHT, z: 1.55, facing: 0 })),
      ...raised.map(({ kind, x }) => ({ id: kind + "Mover", x, z: -1.35, facing: 0 })),
    ],
    props: [
      mat(seed, 0, 1.35, 2.35, 5),
      ...raised.map(({ kind, x, bench }) => ({
        model: AutoMovieArchetypeBench.create({ ...AutoMovieArchetypeBench.REFERENCE, id: kind + "Bench" }, seed),
        start: place(x, 0, bench, 90), fixed: true,
      })),
    ],
    statements: [
      ...floor.map(({ kind, x }) => AutoMovieMotionExercise.exercise({
        id: kind, kind, from: START, body: kind + "Mover", side: "right", count: 1, still: 0.35,
        ground: { type: "offset", from: MAT, by: place(x, 0, 0.2).place },
      })),
      ...raised.map(({ kind }) => AutoMovieMotionExercise.exercise({
        id: kind, kind, from: START, body: kind + "Mover", side: "right", count: 1, still: 0.65,
        on: { site: { type: "offset", from: frame(kind + "Bench", "top"), by: place(0, 0, 0, -90).place } },
      })),
    ],
    end: mark("benchDip/end", 0.35),
    events: [
      { id: "pushUp/plank", label: "Straight support" },
      { id: "widePushUp/bottom1", label: "Wide hands" },
      { id: "pikePushUp/top1", label: "Pike finish" },
      { id: "inclinePushUp/bottom1", label: "Elevated hands" },
      { id: "declinePushUp/top1", label: "Elevated feet" },
      { id: "benchDip/bottom1", label: "Dip below the pad" },
    ],
    checks: ["Compare the three hand spreads on the mat.", "Inspect bench contacts and elbow travel in the back row."],
    camera: { eye: { x: 2.3, y: 4.6, z: 5.5 }, target: { x: 0, y: 0.65, z: 0 } },
  };
}
