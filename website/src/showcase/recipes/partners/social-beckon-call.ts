import { type ISceneRecipe, frame, mark, stand } from "../../catalog/stage";
import { look, pair, sideView, sign, times } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: pair(1.6),
    statements: [
      stand("host"), stand("guest"), look("guest", frame("host", "rightPalm")),
      sign("call", "host", "callWithHead", times(0.25, 0.06, 0.22)),
      sign("beckon", "host", "beckon", times(0.42, 0.2, 0.52, 3, 0.46), mark("call/shown")),
      sign("accept", "guest", "nod", times(0.2, 0, 0.22), mark("beckon/leaves")),
    ],
    camera: sideView, end: mark("accept/end", 0.3),
    events: [
      { id: "call/shown", label: "Tilt the head" },
      { id: "beckon/shown", label: "Curl the fingers" },
      { id: "accept/shown", label: "Nod in reply" },
    ],
    checks: ["Check the repeated finger curl and the visitor's delayed acknowledgement."],
  };
}
