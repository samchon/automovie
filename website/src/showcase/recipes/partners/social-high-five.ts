import { AutoMovieMotionTouch } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark, stand } from "../../catalog/stage";
import { point, withdraw } from "./handling";
import { pair, sideView } from "./social";

export function recipe(_seed: number): ISceneRecipe {
  const a = frame("host", "rightPalm");
  const b = frame("guest", "leftPalm");
  return {
    actors: pair(0.94),
    statements: [
      stand("host"), stand("guest"),
      AutoMovieMotionTouch.highFive({
        id: "slap", from: START, arrives: 0.62, dwell: 0.09,
        offers: [{ end: a, target: point(-0.2, 1.72, 0), stance: FREE }],
        meets: [{ a, b, hold: { turnY: { type: "open" } } }],
        returns: [withdraw("host", "right"), withdraw("guest", "left")], stance: FREE,
      }),
    ],
    camera: sideView, end: mark("slap/end", 0.25),
    events: [
      { id: "slap/contact", label: "Palms meet overhead" },
      { id: "slap/leaves", label: "Rebound" },
    ],
    checks: ["View the palms edge on at contact.", "Check for separate hands before both arms descend."],
  };
}
