import { AutoMovieMotionStance, AutoMovieMotionContact } from "@automovie/motions";
import { type ISceneRecipe, FREE, START, frame, mark } from "../../catalog/stage";
import { actor, body, pivot } from "./performer";

export function recipe(_seed: number): ISceneRecipe {
  return {
    actors: [actor],
    statements: [
      AutoMovieMotionStance.tap({
        id: "impatient", body, from: START, side: "right", with: "toes",
        count: 5, cycle: 0.46, still: 0.66, loads: 0.43, settles: 0.65,
      }),
      AutoMovieMotionContact.rest({
        id: "fold", from: START, arrives: 0.72, lasts: mark("impatient/end"), stance: FREE,
        a: frame(body, "leftUpperArmOuter"), b: frame(body, "rightPalm"), hold: pivot,
      }),
      AutoMovieMotionContact.rest({
        id: "tuck", from: START, arrives: 0.88, lasts: mark("impatient/end"), stance: FREE,
        a: frame(body, "rightForearm"), b: frame(body, "leftPalm"), hold: pivot,
      }),
    ],
    end: mark("impatient/end", 0.32),
    events: [
      { id: "tuck/contact", label: "Arms folded" },
      { id: "impatient/tap0", label: "First tap" },
      { id: "impatient/tap4", label: "Last tap" },
      { id: "impatient/home", label: "Rest" },
    ],
    checks: [
      "Follow the tapping toes while the heel acts as a pivot.",
      "Check the crossed forearms through the weight transfer.",
    ],
    camera: { eye: { x: -1.71, y: 0.8, z: 2.55 }, target: { x: 0, y: 0.87, z: 0.1 } },
  };
}
