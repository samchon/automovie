import { AutoMovieMotionPosture } from "@automovie/motions";
import { type ISceneRecipe, START, mark, stand } from "../../catalog/stage";
import { actor, body } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  const roll = (when: number, tilt: number, nod: number, lift: number, reach: number): AutoMovieMotionPosture.IPlay.IKey => ({
    when,
    values: [
      { of: "neck", axis: "abduction", value: tilt },
      { of: "neck", axis: "flexion", value: nod },
      { of: "leftShoulder", axis: "abduction", value: lift },
      { of: "rightShoulder", axis: "abduction", value: lift },
      { of: "leftShoulder", axis: "flexion", value: reach },
      { of: "rightShoulder", axis: "flexion", value: reach },
    ],
  });
  return {
    actors: [actor],
    statements: [
      stand(body),
      AutoMovieMotionPosture.play({
        id: "roll", body, from: START, pace: { type: "keyed" },
        keys: [
          roll(0, 0, 0, 0, 0), roll(0.69, 0, 14, 0, 6),
          roll(0.78, 13, 0, 11, 3), roll(0.81, 0, -8, 14, -6),
          roll(0.82, -13, 0, 4, -8), roll(0.85, 0, 14, -3, 4), roll(0.81, 0, 0, 0, 0),
        ],
      }),
    ],
    end: mark("roll/end", 0.32),
    events: [
      { id: "roll/key1", label: "Chin down" },
      { id: "roll/key3", label: "Shoulders up and back" },
      { id: "roll/key5", label: "Circle completed" },
    ],
    checks: [
      "Check for one continuous turn through both sides of the neck.",
      "Watch the shoulders settle after the high point.",
    ],
    camera: { eye: { x: 0.68, y: 1.52, z: 1.66 }, target: { x: 0, y: 1.4, z: 0 } },
  };
}
