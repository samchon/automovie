import { AutoMovieMotionWalk } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "walker", x: 0, z: -0.9, facing: 0 }],
    statements: [
      AutoMovieMotionWalk.walk({
        id: "walk", body: "walker", from: START, by: "scene",
        steps: [
          { side: "left", x: 0, z: 0.5, turn: 0 },
          { side: "right", x: 0, z: 1.1, turn: 0 },
          { side: "left", x: 0, z: 1.7, turn: 0 },
          { side: "right", x: 0, z: 1.7, turn: 0 },
        ],
        seconds: 0.56, loads: 0.35, settles: 0.36, shared: 0.22,
        on: AutoMovieMotionWalk.ROLLS, lifts: 0.055,
        arms: { swings: 0.29, out: 0.41 }, trunk: AutoMovieMotionWalk.TRUNK,
      }),
    ],
    end: mark("walk/settled", 0.4),
    camera: { eye: { x: 3.4, y: 1.25, z: 1.2 }, target: { x: 0, y: 0.9, z: 0 } },
    events: [
      { id: "walk/off1", label: "Left foot lifts" },
      { id: "walk/land1", label: "First heel strike" },
      { id: "walk/land2", label: "Right heel strike" },
      { id: "walk/land4", label: "Final footfall" },
      { id: "walk/settled", label: "Both feet down" },
    ],
    checks: ["Follow the heel and toe contacts against the floor grid.", "Check the opposite arm swing at each landing."],
  };
}
