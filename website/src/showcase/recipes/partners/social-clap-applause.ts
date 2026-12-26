import { type ISceneRecipe, mark, stand } from "../../catalog/stage";
import { sign, times } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [{ id: "fan", x: 0, z: 0, facing: 0 }],
    statements: [
      stand("fan"),
      sign("applause", "fan", "clap", times(0.47, 0, 0.6, 5, 0.4)),
    ],
    end: mark("applause/end", 0.25),
    camera: { eye: { x: -1.4, y: 1.6, z: 2 }, target: { x: 0, y: 1.28, z: 0.15 } },
    events: [
      { id: "applause/shown", label: "Bring up both hands" },
      { id: "applause/leaves", label: "Last clap" },
      { id: "applause/end", label: "Lower both hands" },
    ],
    checks: ["Step through each clap and compare the two palm surfaces before and after contact."],
  };
}
