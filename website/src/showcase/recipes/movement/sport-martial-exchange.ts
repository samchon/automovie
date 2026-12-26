import { AutoMovieMotionFight, AutoMovieMotionReach, AutoMovieMotionReaction } from "@automovie/motions";

import { FLOOR, FREE, START, frame, mark, place, stand, type ISceneRecipe } from "../../catalog/stage";
import { GUARD, PUNCH } from "./fight";

export function recipe(): ISceneRecipe {
  return {
    actors: [
      { id: "lead", x: 0, z: -0.52, facing: 0 },
      { id: "partner", x: 0, z: 0.52, facing: 180 },
    ],
    statements: [
      stand("partner", mark("strike/contact")),
      AutoMovieMotionFight.strike({
        id: "strike", from: START, body: "lead", ground: FLOOR, lead: "left", speed: null,
        against: { body: "partner", on: "rightForearm" },
        stance: GUARD, timing: PUNCH, blow: AutoMovieMotionFight.BLOWS.jab,
      }),
      AutoMovieMotionReach.bring({
        id: "parry", from: START, arrives: mark("strike/turn"), stays: mark("strike/contact"), stance: FREE,
        end: frame("partner", "rightPalm"),
        target: { type: "offset", from: frame("partner", "chest"), by: place(0.08, 0.29, 0.24).place },
      }),
      AutoMovieMotionReaction.stagger({
        id: "yield", from: mark("strike/contact"), body: "partner", stood: START,
        way: { x: 0.16, z: -0.98 }, steps: [{ side: "right", goes: 0.45 }, { side: "left", goes: 0.3 }],
        notices: 0.06, tips: 0.14, swings: 0.15, settles: 0.53, tipShare: 0.38, lift: 0.07,
      }),
    ],
    end: mark("yield/stands", 0.4),
    events: [
      { id: "strike/guard", label: "Lead guard" },
      { id: "parry/arrival", label: "Forearm intercepts" },
      { id: "strike/contact", label: "Contact" },
      { id: "yield/caught0", label: "Recovery step" },
      { id: "yield/stands", label: "Balance restored" },
    ],
    checks: ["Inspect the contact between the lead knuckles and the forearm.", "Check that the reaction follows the block."],
    camera: { eye: { x: 3.6, y: 1.3, z: 0.8 }, target: { x: 0, y: 1, z: 0 } },
  };
}
