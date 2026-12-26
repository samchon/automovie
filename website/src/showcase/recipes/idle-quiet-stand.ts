import { AutoMovieMotionExpression, AutoMovieMotionPosture, AutoMovieMotionStance } from "@automovie/motions";
import { type ISceneRecipe, START, mark } from "../catalog/stage";

export function recipe(): ISceneRecipe {
  const body = "performer";
  return {
    actors: [{ id: body, x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionStance.still({ id: "stand", from: START, body, lasts: null }),
      AutoMovieMotionPosture.layOver({
        id: "breath", from: START, lasts: 6, ramp: 0.6,
        law: { type: "wave", period: 3, sines: [{ amplitude: 1, phase: 0 }] },
        on: [
          { type: "coordinate", coordinate: { body, of: "chest", axis: "flexion" }, factor: -2 },
          { type: "coordinate", coordinate: { body, of: "spine", axis: "abduction" }, factor: 0.5, delay: 0.4 },
        ],
      }),
      AutoMovieMotionExpression.blink({
        id: "blink", body, from: mark("start", 1.4),
        blinks: { count: 2, gap: 2.7, close: 0.08, dwell: 0.05, open: 0.15 },
      }),
    ],
    end: mark("breath/end"),
    events: [
      { id: "blink/key1", label: "First blink" },
      { id: "blink/key5", label: "Second blink" },
      { id: "breath/end", label: "Return to rest" },
    ],
    checks: ["Watch the chest rise while both soles stay planted.", "Step through each blink and check both lids."],
  };
}
