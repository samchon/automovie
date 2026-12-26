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
          { sign: "hugSelf", times: times(0.69, 1.06, 0.7) },
          { sign: "shy", times: times(0.84, 1.04, 0.89) },
        ],
      }),
    ],
    end: mark("phrase/end", 0.3),
    events: [
      { id: "phrase/shown0", label: "Hold opposite arms" },
      { id: "phrase/shown1", label: "Look away" },
      { id: "phrase/end", label: "Return to rest" },
    ],
    checks: [
      "Follow the wrists where they cross the ribs.",
      "Check that the gaze turns aside as the hands meet lower down.",
    ],
    camera: { eye: { x: 0.64, y: 1.42, z: 2.19 }, target: { x: 0, y: 1.27, z: 0 } },
  };
}
