import { AutoMovieMotionDance, AutoMovieMotionPosture } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "dancer", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionDance.steps({
        id: "shuffle", body: "dancer", from: START, by: "leg", air: 0.27, lift: 0.15,
        steps: [
          { name: "toe", side: "right", at: 0.53, foot: { z: 0.24, turn: 14 }, ball: true },
          { name: "heel", side: "right", at: 0.89, foot: { z: -0.16, turn: -19 } },
          { name: "flick", side: "left", at: 1.49, foot: { z: 0.27, turn: -15 }, ball: true },
          { name: "back", side: "left", at: 1.88, foot: { turn: 18 } },
          { name: "close", side: "right", at: 2.36, foot: {} },
        ],
      }),
      AutoMovieMotionPosture.play({
        id: "point", body: "dancer", from: START, pace: { type: "eased" },
        keys: [
          { when: mark("shuffle/toe"), values: [{ of: "leftUpperArm", axis: "y", value: -128 }] },
          { when: mark("shuffle/heel"), values: [{ of: "leftUpperArm", axis: "y", value: -20 }] },
          { when: mark("shuffle/flick"), values: [{ of: "rightUpperArm", axis: "y", value: 122 }] },
          { when: mark("shuffle/back"), values: [{ of: "rightUpperArm", axis: "y", value: 16 }] },
        ],
      }),
    ],
    end: mark("shuffle/stood", 0.28),
    events: [
      { id: "shuffle/toe", label: "Point up left" },
      { id: "shuffle/heel", label: "Rock back" },
      { id: "shuffle/flick", label: "Point up right" },
      { id: "shuffle/close", label: "Close" },
    ],
    checks: ["Watch the toe swivel under the diagonal arm.", "Compare the short return steps with the longer accents."],
  };
}
