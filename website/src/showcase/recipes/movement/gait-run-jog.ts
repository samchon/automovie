import { AutoMovieMotionRun } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  const stance = 0.27;
  return {
    actors: [{ id: "runner", x: 0, z: -2.18, facing: 0 }],
    statements: [
      AutoMovieMotionRun.run({
        id: "jog", body: "runner", from: START, by: "scene", first: "left",
        steps: [
          { z: 0.45, stands: 0.31, flies: 0.055 },
          { z: 1.19, stands: 0.28, flies: 0.085 },
          { z: 1.98, stands: stance, flies: 0.095 },
          { z: 2.77, stands: stance, flies: 0.095 },
          { z: 3.56, stands: stance, flies: 0.095 },
          { z: 4.35, stands: stance, flies: 0.095 },
        ],
        leans: 0.4, lifts: 0.21, trunk: AutoMovieMotionRun.TRUNK,
      }),
      // The final heel and toe contacts begin at landing. Give them the same stance as the preceding steps.
      { type: "instant", id: "cut", bounds: [{ after: mark("jog/land6"), least: stance, most: stance }] },
    ],
    end: mark("cut"),
    events: [
      { id: "jog/leaves1", label: "First flight" },
      { id: "jog/land2", label: "Right landing" },
      { id: "jog/leaves3", label: "Cruising flight" },
      { id: "jog/land4", label: "Next right landing" },
      { id: "jog/land6", label: "Cut on footfall" },
    ],
    checks: ["Inspect the airborne gaps frame by frame.", "Check each stance for forefoot drift and compare the two arm swings."],
    camera: { eye: { x: 5.2, y: 1.25, z: 1.1 }, target: { x: 0, y: 0.95, z: 0 } },
  };
}
