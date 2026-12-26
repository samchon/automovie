import { AutoMovieMotionPosture } from "@automovie/motions";

import { mark, type ISceneRecipe } from "../../catalog/stage";
import { MAT_HEIGHT, mat } from "./equipment";
import { series } from "./series";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "student", x: 0, y: MAT_HEIGHT, z: 0, facing: 0 }],
    props: [mat(seed)],
    statements: [
      ...series("student", ["chestStretch", "tricepsStretch"]),
      AutoMovieMotionPosture.play({
        id: "bend", body: "student", from: mark("tricepsStretch/end"), pace: { type: "eased" },
        keys: [
          { when: 0.72, values: [{ of: "neck", axis: "abduction", value: 16 }] },
          { when: 0.88, values: [{ of: "neck", axis: "abduction", value: 0 }] },
          { when: 0.95, values: [
            { of: "rightUpperArm", axis: "x", value: 155 },
            { of: "chest", axis: "abduction", value: 15 },
          ] },
          { when: 1.05, values: [
            { of: "rightUpperArm", axis: "x", value: 0 },
            { of: "chest", axis: "abduction", value: 0 },
          ] },
        ],
      }),
    ],
    end: mark("bend/end", 0.4),
    events: [
      { id: "chestStretch/effort1", label: "Open the chest" },
      { id: "tricepsStretch/effort1", label: "Stretch the upper arm" },
      { id: "bend/key0", label: "Neck tilt" },
      { id: "bend/key2", label: "Reach overhead" },
    ],
    checks: ["Watch the elbow pass behind the head.", "Inspect shoulder clearance as the trunk bends."],
  };
}
