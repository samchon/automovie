import { AutoMovieMotionWalk } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "commuter", x: 0, z: -1.58, facing: 0 }],
    statements: [
      AutoMovieMotionWalk.walk({
        id: "stride", body: "commuter", from: START, by: "scene",
        steps: [
          { side: "right", z: 0.52 }, { side: "left", z: 1.24 },
          { side: "right", z: 1.96 }, { side: "left", z: 2.68 },
          { side: "right", z: 3.17, seconds: 0.49 }, { side: "left", z: 3.17, seconds: 0.5 },
        ],
        seconds: 0.43, loads: 0.27, settles: 0.34, shared: 0.15,
        on: AutoMovieMotionWalk.ROLLS, lifts: 0.064, leans: 0.06,
        arms: { swings: 0.41, out: 0.42 }, trunk: AutoMovieMotionWalk.TRUNK,
      }),
    ],
    end: mark("stride/settled", 0.35),
    events: [
      { id: "stride/off1", label: "Push away" },
      { id: "stride/land2", label: "Full stride" },
      { id: "stride/mid3", label: "Right foot passes" },
      { id: "stride/land5", label: "Shorter step" },
      { id: "stride/settled", label: "Rest" },
    ],
    checks: ["Follow the heel to toe transfer without a flight gap.", "Compare opposite arm drive at successive landings."],
    camera: { eye: { x: 4.5, y: 1.2, z: 1.25 }, target: { x: 0, y: 0.9, z: 0 } },
  };
}
