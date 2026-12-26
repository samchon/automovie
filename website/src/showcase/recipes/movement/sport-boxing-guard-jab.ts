import { AutoMovieArchetypeBoxingGlove, AutoMovieArchetypeHeavyBag } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionFight } from "@automovie/motions";

import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { GUARD, PUNCH } from "./fight";

export function recipe(seed: number): ISceneRecipe {
  const hands = ["left", "right"] as const;
  // Orient the cuff along the fingers, with the socket centred over the palm.
  const quarter = Math.sqrt(0.5);
  return {
    actors: [{ id: "boxer", x: 0, z: -0.48, facing: 0 }],
    props: [
      {
        model: AutoMovieArchetypeHeavyBag.create({ id: "bag", ...AutoMovieArchetypeHeavyBag.REFERENCE }, seed),
        start: place(0.07, 2.1, 0.66, 180), fixed: true,
      },
      ...hands.map((hand) => ({
        model: AutoMovieArchetypeBoxingGlove.create({
          id: hand + "Glove", hand, width: 0.13,
        }, seed),
      })),
    ],
    statements: [
      ...hands.map((hand) => AutoMovieMotionContact.bear({
        id: hand + "Cuff", from: START, balanced: [], lasts: null, pose: FREE,
        ends: [{
          a: {
            type: "offset", from: frame("boxer", hand + "Palm"),
            by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: quarter, y: 0, z: 0, w: quarter } },
          },
          b: frame(hand + "Glove", "wear"),
        }],
      })),
      AutoMovieMotionFight.strike({
        id: "jab", from: START, body: "boxer", lead: "left", ground: FLOOR,
        stance: GUARD, timing: PUNCH, blow: AutoMovieMotionFight.BLOWS.jab, speed: null,
        against: { body: "bag", on: { type: "offset", from: frame("bag", "target"), by: place(0, 0.05, 0).place } },
      }),
    ],
    end: mark("jab/end", 0.45),
    events: [
      { id: "jab/guard", label: "Hands high" },
      { id: "jab/turn", label: "Load the shoulder" },
      { id: "jab/contact", label: "Lead glove at the bag" },
      { id: "jab/end", label: "Back in guard" },
    ],
    checks: ["Inspect glove fit at each wrist and the padding against the bag.", "Check that the rear hand stays at the jaw."],
    camera: { eye: { x: 2.5, y: 1.42, z: 1.3 }, target: { x: 0, y: 1.05, z: 0.06 } },
  };
}
