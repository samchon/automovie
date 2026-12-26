import { AutoMovieMotionReach } from "@automovie/motions";

import { START, frame, mark, place, type ISceneRecipe } from "../../catalog/stage";
import { walk } from "./walk";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "keeper", x: -0.18, z: 0.4, facing: 0 }],
    statements: [
      walk("keeper", {
        seconds: 0.59, on: "Sole", arms: { swings: 0.1, out: 0.52 },
        steps: [
          { side: "left", x: 0.36 },
          { side: "right", x: 0.36 },
          { side: "left", x: 0.36, z: -0.4 },
          { side: "right", x: 0.36, z: -0.79 },
          { side: "left", x: 0.36, z: -0.79 },
          { side: "right", x: 0, z: -0.79 },
          { side: "left", x: 0, z: -0.79 },
        ],
      }),
      AutoMovieMotionReach.look({
        id: "watch", from: START, arrives: 0.3, lasts: null, frame: frame("keeper", "head"),
        axis: { x: 0, y: 0, z: 1 }, within: 3,
        toward: { type: "offset", from: { type: "world" }, by: place(0, 1.42, 2.85).place },
      }),
    ],
    end: mark("keeperWalk/settled", 0.4),
    events: [
      { id: "keeperWalk/off1", label: "Step away" },
      { id: "keeperWalk/land2", label: "Right foot lands" },
      { id: "keeperWalk/mid3", label: "Left foot passes" },
      { id: "keeperWalk/settled", label: "Weight centred" },
    ],
    checks: ["Inspect the head tracking the same mark during the retreat.", "Watch the trailing foot clear the lead heel."],
    camera: { eye: { x: 3.4, y: 1.18, z: 1.6 }, target: { x: 0, y: 0.9, z: 0 } },
  };
}
