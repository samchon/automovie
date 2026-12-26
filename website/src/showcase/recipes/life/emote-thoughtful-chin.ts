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
          { sign: "strokeChin", times: times(0.6, 0.22, 0.6, 2, 0.88) },
          { sign: "nodThoughtful", times: times(0.53, 0.21, 0.64, 1, 0.74) },
        ],
      }),
    ],
    end: mark("phrase/end", 0.3),
    events: [
      { id: "phrase/shown0", label: "Stroke the chin" },
      { id: "phrase/shown1", label: "Nod" },
      { id: "phrase/end", label: "Return to rest" },
    ],
    checks: [
      "Watch the index finger travel from jaw to chin.",
      "Check that the nod follows the upward glance.",
    ],
    camera: { eye: { x: -0.88, y: 1.66, z: 1.38 }, target: { x: 0, y: 1.51, z: 0 } },
  };
}
