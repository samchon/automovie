import { AutoMovieMotionExpression, AutoMovieMotionReach } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark, stand } from "../../catalog/stage";
import { actor, body, offset, pivot } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  const brow = frame(body, "forehead");
  const hand = frame(body, "rightHandBack");
  return {
    actors: [actor],
    statements: [
      stand(body),
      AutoMovieMotionReach.through({
        id: "wipe", from: START,
        targets: [
          { end: hand, target: offset(brow, 0.055, 0.009, 0), hold: pivot, arrives: 0.83, stance: FREE },
          { end: hand, target: brow, hold: pivot, arrives: 0.42, stance: FREE },
          { end: hand, target: offset(brow, -0.066, 0.01, 0), hold: pivot, arrives: 0.4, stance: FREE },
          { end: hand, target: { type: "held", frame: hand, at: START }, arrives: 0.78, stance: FREE },
        ],
      }),
      AutoMovieMotionExpression.show({
        id: "relief", body, from: mark("wipe/arrival0"), face: "content",
        intensity: 0.87, rises: 0.52, holds: 0.62, falls: 0.61,
      }),
    ],
    end: mark("relief/end", 0.32),
    events: [
      { id: "wipe/arrival0", label: "Reach across" },
      { id: "wipe/arrival1", label: "Centre of brow" },
      { id: "wipe/arrival2", label: "Sweep out" },
      { id: "wipe/end", label: "Lower the hand" },
    ],
    checks: [
      "Track the back of the hand across the brow.",
      "Watch the eyes and the corners of the mouth relax.",
    ],
    camera: { eye: { x: -0.82, y: 1.63, z: 1.58 }, target: { x: 0, y: 1.47, z: 0 } },
  };
}
