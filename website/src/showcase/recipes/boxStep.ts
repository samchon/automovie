import { AutoMovieMotionDance } from "@automovie/motions";

import { type ISceneRecipe, START, mark } from "../catalog/stage";

export function boxStep(): ISceneRecipe {
  return {
    actors: [{ id: "dancer", x: 0.12, z: -0.15, facing: 0 }],
    statements: [
      AutoMovieMotionDance.steps({
        id: "box", body: "dancer", from: START, by: "leg", lift: 0.065, closes: 0.4, endFacing: 0,
        opening: { left: "off forward", right: "off side" },
        steps: [
          { name: "forward", at: 0.6, side: "left", until: "off back", foot: { z: 0.32 }, air: 0.35, bears: "Sole", facing: 0 },
          { name: "side", at: 1.2, side: "right", until: "off close", foot: { x: -0.28, z: 0.32 }, air: 0.35, bears: "Sole", facing: 0 },
          { name: "back", at: 1.8, side: "left", until: "off home", foot: { x: -0.28 }, air: 0.35, bears: "Sole", facing: 0 },
          { name: "close", at: 2.4, side: "right", until: null, foot: {}, air: 0.35, bears: "Sole", facing: 0 },
          { name: "home", at: 3, side: "left", until: null, foot: {}, air: 0.35, bears: "Sole", facing: 0 },
        ],
      }),
    ],
    end: mark("box/stood", 0.25),
    camera: { eye: { x: 1.2, y: 2.3, z: 2.8 }, target: { x: 0, y: 0.8, z: 0 } },
  };
}
