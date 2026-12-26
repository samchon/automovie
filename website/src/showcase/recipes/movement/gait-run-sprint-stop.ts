import { AutoMovieMotionRun } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "sprinter", x: 0, z: -2.34, facing: 0 }],
    statements: [
      AutoMovieMotionRun.runAndStop({
        id: "dash", from: START, body: "sprinter", by: "scene", heels: false,
        lifts: 0.27, leans: 0.37, trunk: AutoMovieMotionRun.TRUNK,
        steps: [
          { z: 0.62, stands: 0.24, flies: 0.08 },
          { z: 1.64, stands: 0.18, flies: 0.11 },
          { z: 2.73, stands: 0.16, flies: 0.13 },
          { z: 3.61, stands: 0.22, flies: 0.09 },
          { z: 4.23, stands: 0.27, flies: 0.065 },
          { z: 4.67, stands: 0.33, flies: 0.04 },
        ],
      }),
    ],
    end: mark("dash/stands", 0.63),
    events: [
      { id: "dash/leaves1", label: "Launch" },
      { id: "dash/land3", label: "Long stride" },
      { id: "dash/land5", label: "Brake" },
      { id: "dash/stands", label: "Still after the stop" },
    ],
    checks: ["Follow the shortening steps into the last plant.", "Watch for sliding after the hips stop."],
    camera: { eye: { x: 5.5, y: 1.4, z: 1.36 }, target: { x: 0, y: 0.9, z: 0 } },
  };
}
