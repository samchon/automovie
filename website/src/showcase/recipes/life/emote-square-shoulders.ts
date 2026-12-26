import { AutoMovieMotionSign } from "@automovie/motions";
import { type ISceneRecipe, START, mark, stand } from "../../catalog/stage";
import { actor, body, times } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      stand(body),
      AutoMovieMotionSign.phrase({
        id: "phrase", body, from: mark("start", 0.3), stood: START, side: "right",
        signs: [
          { sign: "squareShoulders", times: times(0.61, 0.76, 0.49) },
          { sign: "liftChin", times: times(0.38, 0.9, 0.65) },
        ],
      }),
    ],
    end: mark("phrase/end", 0.3),
    events: [
      { id: "phrase/shown0", label: "Draw shoulders back" },
      { id: "phrase/shown1", label: "Raise the chin" },
      { id: "phrase/end", label: "Return to rest" },
    ],
    checks: [
      "Inspect the chest lift before the change in gaze.",
      "Check the fists relax as the actor settles.",
    ],
    camera: { eye: { x: 1.09, y: 1.5, z: 2.2 }, target: { x: 0, y: 1.31, z: 0 } },
  };
}
