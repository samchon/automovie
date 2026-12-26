import { mark, type ISceneRecipe } from "../../catalog/stage";
import { walk } from "./walk";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "visitor", x: 0, z: -1.06, facing: 0 }],
    statements: [
      walk("visitor", {
        seconds: 0.84, shared: 0.36, lifts: 0.042, arms: { swings: 0.18, out: 0.4 },
        steps: [
          { side: "left", z: 0.34 },
          { side: "right", z: 0.82 },
          { side: "left", z: 1.29 },
          { side: "right", z: 1.77 },
          { side: "left", z: 2.12 },
          { side: "right", z: 2.12 },
        ],
      }),
    ],
    end: mark("visitorWalk/settled", 0.4),
    events: [
      { id: "visitorWalk/off1", label: "Step away" },
      { id: "visitorWalk/land2", label: "Right foot lands" },
      { id: "visitorWalk/mid3", label: "Left foot passes" },
      { id: "visitorWalk/settled", label: "Weight centred" },
    ],
    checks: ["Compare the longer double supports with a brisk walk.", "Track the wrists past the hips."],
    camera: { eye: { x: 3.4, y: 1.18, z: 1.6 }, target: { x: 0, y: 0.9, z: 0 } },
  };
}
