import { AutoMovieMotionDance, AutoMovieMotionPosture } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "dancer", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionPosture.show({
        id: "arch", from: START, arrives: 0.54, lasts: mark("spin/stood"),
        bends: [
          { coordinate: { body: "dancer", of: "rightUpperArm", axis: "x" }, value: 148 },
          { coordinate: { body: "dancer", of: "rightLowerArm", axis: "flexion" }, value: 56 },
        ],
      }),
      AutoMovieMotionDance.steps({
        id: "spin", from: mark("arch/arrival"), body: "dancer", by: "leg", lift: 0.06, air: 0.24,
        steps: [
          { name: "open", at: 0.43, side: "left", foot: { turn: 90 }, ball: true },
          { name: "back", at: 0.81, side: "right", foot: { turn: 180 }, ball: true },
          { name: "close", at: 1.19, side: "left", foot: { turn: 270 }, ball: true },
          { name: "return", at: 1.57, side: "right", foot: { turn: 360 }, ball: true },
          { name: "face", at: 2.01, side: "left", foot: { turn: 360 } },
        ],
      }),
    ],
    end: mark("spin/stood", 0.32),
    events: [
      { id: "arch/arrival", label: "Arm overhead" },
      { id: "spin/back", label: "Halfway around" },
      { id: "spin/return", label: "Complete the turn" },
      { id: "spin/stood", label: "Heels settle" },
    ],
    checks: ["Watch the hand clear the crown throughout the turn.", "Inspect the direction of each toe pivot."],
  };
}
