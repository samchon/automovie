import { AutoMovieArchetypeStairs } from "@automovie/archetypes";
import { AutoMovieMotionWalk } from "@automovie/motions";

import { FLOOR, START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";

export function recipe(seed: number): ISceneRecipe {
  const step = (side: "left" | "right", n: number, waits?: number): AutoMovieMotionWalk.IMark => ({
    side, lift: 0.21, waits,
    to: {
      type: "offset", from: n === 0 ? FLOOR : frame("flight", "step" + n),
      by: place(side === "left" ? 0.105 : -0.105, 0, n === 0 ? -0.21 : 0.16).place,
    },
  });
  return {
    actors: [{ id: "climber", x: 0, z: -0.25, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeStairs.create({
        id: "flight", steps: 3, tread: 0.32, mass: 40, rail: "right", riser: 0.165,
      }, seed),
      start: place(0, 0, 0), fixed: true,
    }],
    statements: [
      AutoMovieMotionWalk.onMarks({
        id: "climb", body: "climber", from: START, seconds: 0.68, shared: 0.25, loads: 0.44,
        marks: [
          step("right", 1), step("left", 2), step("right", 3), step("left", 3),
          step("right", 2, 0.72), step("left", 1), step("right", 0), step("left", 0),
        ],
      }),
    ],
    end: mark("climb/end", 0.4),
    events: [
      { id: "climb/land1", label: "Step up" },
      { id: "climb/land4", label: "Both feet on the landing" },
      { id: "climb/land5", label: "Back down" },
      { id: "climb/land8", label: "Floor" },
    ],
    checks: ["Inspect toe clearance at every nosing.", "Check both soles on each tread before descending backward."],
    camera: { eye: { x: 3.85, y: 1.35, z: 0.35 }, target: { x: 0, y: 1.12, z: 0.45 } },
  };
}
