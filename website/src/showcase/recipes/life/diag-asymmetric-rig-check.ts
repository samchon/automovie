import { AutoMovieMotionPosture } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { actor, body } from "./performer";
import { plantLeftFoot } from "./diagnosticSupport";

export function recipe(_seed: number): ISceneRecipe {
  const bend = (of: string, value: number, axis = "flexion") => ({ coordinate: { body, of, axis }, value });
  return {
    actors: [actor],
    statements: [
      plantLeftFoot(),
      AutoMovieMotionPosture.show({
        id: "pose", from: START, arrives: 1.25, lasts: 2.4,
        bends: [
          bend("head", 23, "twist"), bend("spine", -9, "twist"),
          bend("leftUpperArm", -58, "y"), bend("leftLowerArm", 105),
          bend("rightUpperArm", 28, "x"), bend("rightLowerArm", 43),
          bend("leftIndexProximal", 58), bend("leftIndexIntermediate", 70),
          bend("rightLittleProximal", 62), bend("rightLittleIntermediate", 76),
          bend("rightUpperLeg", 35), bend("rightLowerLeg", 61),
        ],
      }),
    ],
    end: mark("pose/end"),
    events: [
      { id: "pose/arrival", label: "Opposing twists" },
      { id: "pose/end", label: "Hold for comparison" },
    ],
    checks: [
      "Compare the raised left arm with the lifted right knee.",
      "Look for a curled left index finger and right little finger.",
      "Inspect the opposing turns of head and spine from behind.",
    ],
    camera: { eye: { x: -0.55, y: 1.11, z: 3.15 }, target: { x: 0, y: 0.94, z: 0 } },
  };
}
