import { AutoMovieMotionPosture } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { actor, body } from "./performer";
import { plantLeftFoot } from "./diagnosticSupport";

export function recipe(_seed: number): ISceneRecipe {
  const pose = (when: number, bend: number, hip = bend): AutoMovieMotionPosture.IPlay.IKey => ({
    when,
    values: [
      { of: "leftUpperArm", axis: "x", value: bend },
      { of: "rightLowerArm", axis: "flexion", value: bend },
      { of: "rightUpperLeg", axis: "flexion", value: hip },
      { of: "rightLowerLeg", axis: "flexion", value: bend },
    ],
  });
  return {
    actors: [actor],
    statements: [
      plantLeftFoot(),
      AutoMovieMotionPosture.play({
        id: "range", body, from: START, pace: { type: "eased" },
        keys: [
          pose(0, 0), pose(0.95, 45), pose(0.88, 90), pose(0.72, 120),
          pose(0.65, 135, 120), pose(0.7, 135, 120), pose(1.8, 0),
        ],
      }),
    ],
    end: mark("range/end", 0.35),
    events: [
      { id: "range/key1", label: "45 degrees" },
      { id: "range/key2", label: "90 degrees" },
      { id: "range/key3", label: "120 degrees" },
      { id: "range/key4", label: "135 degrees with hip held at 120" },
      { id: "range/end", label: "Neutral" },
    ],
    checks: [
      "Compare the left shoulder and right elbow at each stop.",
      "Check the right knee against the hip and inspect any reported joint limits.",
    ],
    camera: { eye: { x: -2.8, y: 1.1, z: 1.7 }, target: { x: 0, y: 1, z: 0.12 } },
  };
}
