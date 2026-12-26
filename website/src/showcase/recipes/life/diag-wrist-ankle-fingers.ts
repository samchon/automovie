import { AutoMovieMotionPosture } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../../catalog/stage";
import { actor, body } from "./performer";
import { plantLeftFoot } from "./diagnosticSupport";

export function recipe(_seed: number): ISceneRecipe {
  const pose = (
    when: number, wrist: number, ankle: number, base: number, middle: number, tip: number, lifted = true,
  ): AutoMovieMotionPosture.IPlay.IKey => {
    const flex = (of: string, value: number) => ({ of, axis: "flexion", value });
    return {
      when,
      values: [
        flex("rightLowerArm", lifted ? 74 : 0), flex("rightHand", wrist),
        flex("rightUpperLeg", lifted ? 42 : 0), flex("rightLowerLeg", lifted ? 60 : 0),
        flex("rightFoot", ankle), flex("rightThumbProximal", base / 2),
        ...["Index", "Middle", "Ring", "Little"].flatMap((digit) => [
          flex("right" + digit + "Proximal", base),
          flex("right" + digit + "Intermediate", middle),
          flex("right" + digit + "Distal", tip),
        ]),
      ],
    };
  };
  return {
    actors: [actor],
    statements: [
      plantLeftFoot(),
      AutoMovieMotionPosture.play({
        id: "curl", body, from: START, pace: { type: "eased" },
        keys: [
          pose(0, 0, 0, 0, 0, 0, false), pose(0.9, 0, 0, 0, 0, 0),
          pose(0.8, -38, 14, 0, 76, 51), pose(0.9, 40, -28, 74, 92, 54),
          pose(0.8, 0, 0, 0, 0, 0), pose(0.9, 0, 0, 0, 0, 0, false),
        ],
      }),
    ],
    end: mark("curl/end", 0.3),
    events: [
      { id: "curl/key1", label: "Open hand" },
      { id: "curl/key2", label: "Hook and toes up" },
      { id: "curl/key3", label: "Fist and toes down" },
      { id: "curl/key4", label: "Reopen" },
    ],
    checks: [
      "Check that only the two outer finger joints curl in the hook.",
      "Compare the wrist and raised ankle at the two extremes.",
    ],
    camera: { eye: { x: -1.78, y: 0.88, z: 1.4 }, target: { x: -0.15, y: 0.8, z: 0.2 } },
  };
}
