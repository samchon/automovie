import { type ISceneRecipe, mark } from "../../catalog/stage";
import { series } from "./series";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "athlete", x: 0, z: -0.22, facing: 0 }],
    statements: series("athlete", ["squat", "splitSquat", "lunge", "highKnees", "calfRaise", "pistolSquat"]),
    end: mark("pistolSquat/end", 0.5),
    events: [
      { id: "squat/bottom1", label: "Squat" },
      { id: "splitSquat/bottom1", label: "Split stance" },
      { id: "lunge/bottom1", label: "Forward lunge" },
      { id: "highKnees/top1", label: "Knee lift" },
      { id: "calfRaise/effort1", label: "Heel lift" },
      { id: "pistolSquat/low1", label: "Single leg squat" },
    ],
    checks: ["Compare support under the heels and forefeet across the set.", "Watch the free leg and knee alignment in the last squat."],
    camera: { eye: { x: 2.4, y: 1.25, z: 2.55 }, target: { x: 0, y: 0.88, z: 0 } },
  };
}
