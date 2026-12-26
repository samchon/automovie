import { AutoMovieMotionExercise, AutoMovieMotionPosture } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "dancer", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionExercise.exercise({
        id: "rock", from: START, body: "dancer", kind: "streetRock", side: "left", still: 0.38, count: 3,
      }),
      AutoMovieMotionPosture.play({
        id: "wave", from: mark("rock/ready"), body: "dancer", pace: { type: "eased" },
        keys: [
          { when: 0.23, values: [{ of: "leftUpperArm", axis: "y", value: -95 }] },
          { when: 0.19, values: [{ of: "leftLowerArm", axis: "flexion", value: 54 }] },
          { when: 0.19, values: [{ of: "leftHand", axis: "flexion", value: 33 }] },
          { when: 0.24, values: [{ of: "leftHand", axis: "flexion", value: -18 }] },
          { when: 0.22, values: [{ of: "leftLowerArm", axis: "flexion", value: 10 }] },
          { when: 0.29, values: [{ of: "leftUpperArm", axis: "y", value: -15 }] },
        ],
      }),
    ],
    end: mark("rock/end", 0.24),
    events: [
      { id: "rock/ready", label: "Open the stance" },
      { id: "wave/key0", label: "Shoulder lifts" },
      { id: "wave/key1", label: "Elbow follows" },
      { id: "wave/key2", label: "Wrist crests" },
      { id: "rock/end", label: "Release" },
    ],
    checks: ["Track the wave from shoulder through elbow to wrist.", "Inspect supporting foot contact during the rock."],
  };
}
