import { AutoMovieMotionDance } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "dancer", x: 0.12, z: -0.15, facing: 0 }],
    statements: [
      AutoMovieMotionDance.steps({
        id: "box", body: "dancer", from: START, by: "leg", lift: 0.065, air: 0.35,
        steps: [
          { name: "forward", at: 0.6, side: "left", foot: { z: 0.32 } },
          { name: "side", at: 1.2, side: "right", foot: { x: -0.28, z: 0.32 } },
          { name: "back", at: 1.8, side: "left", foot: { x: -0.28 } },
          { name: "close", at: 2.4, side: "right", foot: {} },
          { name: "home", at: 3, side: "left", foot: {} },
        ],
      }),
    ],
    end: mark("box/stood", 0.25),
    events: [
      { id: "box/forward", label: "Forward" },
      { id: "box/side", label: "Side" },
      { id: "box/back", label: "Back" },
      { id: "box/close", label: "Close the box" },
      { id: "box/home", label: "Recover stance" },
    ],
    checks: ["Trace the four corners from overhead.", "Inspect the planted foot while the other changes direction."],
    camera: { eye: { x: 1.2, y: 2.3, z: 2.8 }, target: { x: 0, y: 0.8, z: 0 } },
  };
}
