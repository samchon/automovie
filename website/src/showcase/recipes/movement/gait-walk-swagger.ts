import { mark, type ISceneRecipe } from "../../catalog/stage";
import { walk } from "./walk";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "model", x: 0, z: -1.42, facing: 0 }],
    statements: [
      walk("model", {
        seconds: 0.6, toes: 7, passes: 0.05, arms: { swings: 0.43, out: 0.52 },
        trunk: { pelvis: 10, chest: 21 },
        steps: [
          { side: "left", x: 0.04, z: 0.49 },
          { side: "right", x: -0.04, z: 1.1 },
          { side: "left", x: 0.04, z: 1.74 },
          { side: "right", x: -0.04, z: 2.38 },
          { side: "left", x: 0, z: 2.83 },
          { side: "right", x: 0, z: 2.83 },
        ],
      }),
    ],
    end: mark("modelWalk/settled", 0.4),
    events: [
      { id: "modelWalk/off1", label: "Step away" },
      { id: "modelWalk/land2", label: "Right foot lands" },
      { id: "modelWalk/mid3", label: "Left foot passes" },
      { id: "modelWalk/settled", label: "Weight centred" },
    ],
    checks: ["Compare the counter-rotation of chest and hips on alternating steps.", "Watch the planted heel during the shoulder roll."],
    camera: { eye: { x: 1.3, y: 1.26, z: 4.3 }, target: { x: 0, y: 0.94, z: 0 } },
  };
}
