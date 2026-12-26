import { AutoMovieMotionDance, AutoMovieMotionPosture } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "dancer", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionDance.steps({
        id: "shift", from: START, body: "dancer", by: "leg", lift: 0.056, air: 0.31,
        steps: [
          { name: "left", at: 0.57, side: "left", foot: { x: 0.39 } },
          { name: "touchRight", at: 1.14, side: "right", foot: { x: 0.4 }, ball: true },
          { name: "right", at: 1.71, side: "right", foot: {} },
          { name: "touchLeft", at: 2.28, side: "left", foot: {}, ball: true },
        ],
      }),
      AutoMovieMotionPosture.play({
        id: "swing", body: "dancer", from: START, pace: { type: "eased" },
        keys: [
          { when: mark("shift/left"), values: [{ of: "rightUpperArm", axis: "x", value: 48 }] },
          { when: mark("shift/touchRight"), values: [{ of: "rightUpperArm", axis: "x", value: 6 }] },
          { when: mark("shift/right"), values: [{ of: "leftUpperArm", axis: "x", value: 48 }] },
          { when: mark("shift/touchLeft"), values: [{ of: "leftUpperArm", axis: "x", value: 6 }] },
        ],
      }),
    ],
    end: mark("shift/stood", 0.3),
    events: [
      { id: "shift/left", label: "Lead left" },
      { id: "shift/touchRight", label: "Tap right" },
      { id: "shift/right", label: "Lead right" },
      { id: "shift/touchLeft", label: "Tap left" },
    ],
    checks: ["Inspect the light toe taps before the reversal.", "Compare hand swing to the opposite step."],
  };
}
