import { AutoMovieMotionPassage } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";
import { MAT_HEIGHT, mat } from "./equipment";
import { plant, pose } from "./inversion";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "gymnast", x: 0, y: MAT_HEIGHT, z: -0.55, facing: 0 }],
    props: [mat(seed, 0, 0, 3.1, 1.35)],
    statements: [
      AutoMovieMotionPassage.course({
        id: "balance", from: START,
        beats: [
          pose("hinge", 0.72, 0, 0.8, -0.29, 76, 0, [0.07, 0.07]),
          pose("brace", 0.51, 0, 0.83, -0.09, 108, 0, [0.07, 0.36]),
          pose("kick", 0.37, 0, 0.98, 0.05, 132, 0, [0.08, 1.65]),
          pose("inverted", 0.64, 0, 1.21, 0.23, 180, 0, [2.09, 2.09]),
          pose("hold", 1.25, 0, 1.21, 0.23, 180, 0, [2.09, 2.09]),
          pose("step", 0.73, 0, 0.87, -0.03, 115, 0, [0.07, 1.35]),
          pose("land", 0.48, 0, 0.8, -0.26, 72, 0, [0.07, 0.07]),
          pose("stand", 0.76, 0, 0.94, -0.55, 0, 0, [0.07, 0.07]),
        ],
        contacts: [
          plant("leftSole", 0.1, -0.51, "begin", "kick", null),
          plant("rightSole", -0.1, -0.51, "begin", "hinge", null),
          plant("leftPalm", 0.19, 0.23, "brace", "step", "hinge"),
          plant("rightPalm", -0.19, 0.23, "brace", "step", "hinge"),
          plant("leftSole", 0.1, -0.51, "step", null, "hold"),
          plant("rightSole", -0.1, -0.51, "land", null, "step"),
        ],
        balanced: [
          { bodies: ["gymnast"], from: "inverted", to: "hold" },
          { bodies: ["gymnast"], from: "stand", to: null },
        ],
      }),
    ],
    end: mark("balance/stand", 0.4),
    events: [
      { id: "balance/brace", label: "Palms take weight" },
      { id: "balance/kick", label: "Last foot leaves" },
      { id: "balance/inverted", label: "Both legs up" },
      { id: "balance/hold", label: "End of hold" },
      { id: "balance/step", label: "First foot lands" },
      { id: "balance/stand", label: "Upright" },
    ],
    checks: ["Inspect palm slip and support reserve throughout the inverted hold.", "Watch entry and exit velocity as support changes."],
    camera: { eye: { x: 3.86, y: 1.22, z: 1.23 }, target: { x: 0, y: 1.12, z: -0.1 } },
  };
}
