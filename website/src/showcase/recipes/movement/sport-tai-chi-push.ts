import { AutoMovieMotionReach, AutoMovieMotionStance } from "@automovie/motions";

import { FREE, START, frame, mark, type ISceneRecipe } from "../../catalog/stage";
import { point } from "./performance";

export function recipe(): ISceneRecipe {
  return {
    actors: [{ id: "student", x: 0, z: 0, facing: 0 }],
    statements: [
      AutoMovieMotionStance.step({
        id: "shift", body: "student", from: START, side: "left", to: { x: 0.08, z: 0.45 },
        still: 0.48, loads: 0.83, swings: 0.96, bears: 1.75, share: 0.69, sinks: 0.1,
      }),
      ...(["left", "right"] as const).map((side) => AutoMovieMotionReach.bring({
        id: side + "Push", from: mark("shift/plants"), arrives: mark("shift/over"), stays: null, stance: FREE,
        end: frame("student", side + "Palm"), target: point(side === "left" ? 0.2 : -0.2, 1.21, 0.84),
      })),
    ],
    end: mark("shift/over", 0.85),
    events: [
      { id: "shift/loads", label: "Shift onto the right" },
      { id: "shift/plants", label: "Heel lands" },
      { id: "leftPush/arrival", label: "Palms extend together" },
    ],
    checks: ["Compare the two hands as weight moves forward.", "Inspect the rear toes during the transfer."],
  };
}
