import { AutoMovieArchetypeDumbbell } from "@automovie/archetypes";
import { AutoMovieMotionExercise } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const set = ["curl", "frontRaise", "lateralRaise", "overheadPress", "bentOverRow"] as const;
  return {
    actors: [{ id: "lifter", x: 0, z: 0, facing: 0 }],
    props: ["leftWeight", "rightWeight"].map((id) => ({
      model: AutoMovieArchetypeDumbbell.create({ id, ...AutoMovieArchetypeDumbbell.REFERENCE }, seed),
    })),
    statements: [
      ...set.map((kind, i) => AutoMovieMotionExercise.exercise({
        id: kind, kind, body: "lifter", side: "right", count: 1, still: 0.48, stood: START,
        from: i === 0 ? START : mark(set[i - 1] + "/end"),
        ...(i + 1 === set.length ? {} : { until: mark(kind + "/end") }),
        loads: { hands: { left: "leftWeight", right: "rightWeight" }, arrives: 0.18, closes: 0.24 },
      })),
    ],
    end: mark("bentOverRow/end", 0.5),
    events: [
      { id: "curl/effort1", label: "Curl" },
      { id: "frontRaise/effort1", label: "Raise forward" },
      { id: "lateralRaise/effort1", label: "Open wide" },
      { id: "overheadPress/effort1", label: "Press overhead" },
      { id: "bentOverRow/effort1", label: "Row" },
    ],
    checks: ["Compare the dumbbell paths and grip spacing.", "Inspect the wrists at each reversal and the trunk hinge in the row."],
  };
}
