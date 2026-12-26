import { AutoMovieArchetypeDumbbell } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionExercise } from "@automovie/motions";

import { FREE, START, frame, mark, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const set = ["curl", "frontRaise", "lateralRaise", "overheadPress", "bentOverRow"] as const;
  const sides = ["left", "right"] as const;
  const handle = {
    position: { x: 0, y: AutoMovieArchetypeDumbbell.REFERENCE.diameter / 2, z: 0 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
  };
  return {
    actors: [{ id: "lifter", x: 0, z: 0, facing: 0 }],
    props: sides.map((side) => ({
      model: AutoMovieArchetypeDumbbell.create({ id: side + "Weight", ...AutoMovieArchetypeDumbbell.REFERENCE }, seed),
      start: { in: frame("lifter", side + "Palm"), frame: "grip", place: handle },
    })),
    statements: [
      ...sides.map((side) => AutoMovieMotionContact.hold({
        id: side + "Hold", from: START, lasts: null, stance: FREE,
        a: { type: "offset", from: frame("lifter", side + "Palm"), by: handle },
        b: frame(side + "Weight", "grip"),
      })),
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
