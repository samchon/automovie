import { AutoMovieMotionPosture } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";
import { walk } from "./walk";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "scout", x: 0, z: -0.84, facing: 0 }],
    statements: [
      walk("scout", {
        seconds: 0.73, on: "ToePads", lifts: 0.084, bobs: 0.012, arms: null,
        steps: [
          { side: "left", z: 0.29 },
          { side: "right", z: 0.66 },
          { side: "left", z: 1.03 },
          { side: "right", z: 1.39 },
          { side: "left", z: 1.68 },
          { side: "right", z: 1.68 },
        ],
      }),
      AutoMovieMotionPosture.show({
        id: "guard", from: START, arrives: 0.52, lasts: mark("scoutWalk/settled"),
        bends: [
          { coordinate: { body: "scout", of: "leftLowerArm", axis: "flexion" }, value: 85 },
          { coordinate: { body: "scout", of: "rightLowerArm", axis: "flexion" }, value: 78 },
        ],
      }),
    ],
    end: mark("scoutWalk/settled", 0.4),
    events: [
      { id: "scoutWalk/off1", label: "Step away" },
      { id: "scoutWalk/land2", label: "Right foot lands" },
      { id: "scoutWalk/mid3", label: "Left foot passes" },
      { id: "scoutWalk/settled", label: "Weight centred" },
    ],
    checks: ["Look for heel clearance throughout the quiet steps.", "Check that both hands stay raised as the shoulders turn."],
    camera: { eye: { x: 3.4, y: 1.18, z: 1.6 }, target: { x: 0, y: 0.9, z: 0 } },
  };
}
