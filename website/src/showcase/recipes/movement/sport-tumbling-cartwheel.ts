import { AutoMovieMotionPassage } from "@automovie/motions";

import { START, mark, type ISceneRecipe } from "../../catalog/stage";
import { MAT_HEIGHT, mat } from "./equipment";
import { plant, pose } from "./inversion";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "gymnast", x: -1.05, y: MAT_HEIGHT, z: -0.04, facing: 0 }],
    props: [mat(seed, 0, 0, 1.65, 3.8)],
    statements: [
      AutoMovieMotionPassage.course({
        id: "wheel", from: START,
        beats: [
          pose("lunge", 0.5, -0.88, 0.8, 0, 0, -33, [0.07, 0.07]),
          pose("firstHand", 0.43, -0.55, 0.85, 0, 0, -95, [0.07, 0.56]),
          pose("secondHand", 0.22, -0.3, 1.01, 0, 0, -132, [0.07, 1.78]),
          pose("split", 0.28, 0, 1.17, 0, 0, -180, [1.55, 1.55]),
          pose("release", 0.22, 0.33, 1, 0, 0, -228, [1.66, 0.48]),
          pose("firstFoot", 0.26, 0.62, 0.82, 0, 0, -272, [0.63, 0.07]),
          pose("secondFoot", 0.36, 0.9, 0.83, 0, 0, -327, [0.07, 0.07]),
          pose("recover", 0.47, 1.05, 0.94, 0, 0, -360, [0.07, 0.07]),
        ],
        contacts: [
          plant("rightSole", -1.15, 0, "begin", "lunge", null),
          plant("leftSole", -0.95, 0, "begin", "secondHand", null),
          plant("leftPalm", -0.22, 0, "firstHand", "release", "lunge"),
          plant("rightPalm", 0.22, 0, "secondHand", "firstFoot", "firstHand"),
          plant("rightSole", 0.94, 0, "firstFoot", null, "split"),
          plant("leftSole", 1.16, 0, "secondFoot", null, "release"),
        ],
        balanced: [{ bodies: ["gymnast"], from: "recover", to: null }],
      }),
    ],
    end: mark("wheel/end", 0.4),
    events: [
      { id: "wheel/firstHand", label: "Left palm" },
      { id: "wheel/secondHand", label: "Right palm" },
      { id: "wheel/split", label: "Inverted split" },
      { id: "wheel/firstFoot", label: "Right foot" },
      { id: "wheel/secondFoot", label: "Left foot" },
    ],
    checks: ["Watch the hand to hand transfer and check the head clears the mat.", "Follow pelvic motion through the inversion and both landings."],
    camera: { eye: { x: 0.4, y: 1.2, z: 4.6 }, target: { x: 0, y: 1, z: 0 } },
  };
}
