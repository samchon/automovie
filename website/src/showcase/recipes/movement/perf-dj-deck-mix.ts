import { AutoMovieArchetypeDjDeck, AutoMovieArchetypeTable } from "@automovie/archetypes";
import { AutoMovieMotionContact } from "@automovie/motions";

import { FREE, START, frame, mark, place, stand, type ISceneRecipe } from "../../catalog/stage";
import { pulse } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "dj", x: 0, z: 0, facing: 0 }],
    props: [
      {
        model: AutoMovieArchetypeTable.create({
          id: "console", kind: "dining", length: 1.2, depth: 0.48, height: 0.91, mass: 16,
        }, seed),
        start: place(0, 0, 0.45), fixed: true,
      },
      {
        model: AutoMovieArchetypeDjDeck.create({ ...AutoMovieArchetypeDjDeck.REFERENCE, id: "deck" }, seed),
        start: place(0, 0.91, 0.45), fixed: true,
      },
    ],
    statements: [
      stand("dj"),
      AutoMovieMotionContact.drive({
        id: "scratch", from: START, arrives: 0.58, lasts: 0.24, stance: FREE, pace: { type: "eased" },
        a: { type: "offset", from: frame("deck", "leftPlatter"), by: place(0.065, 0, 0).place },
        b: frame("dj", "leftMiddlePad"), coordinate: { body: "deck", of: "leftPlatter" },
        values: [
          { when: 0.32, value: 42 }, { when: 0.29, value: -25 },
          { when: 0.32, value: 28 }, { when: 0.23, value: -12 }, { when: 0.36, value: 45 },
        ],
      }),
      AutoMovieMotionContact.drive({
        id: "mix", from: START, arrives: 0.73, lasts: 0.3, stance: FREE, pace: { type: "eased" },
        a: frame("deck", "crossfader"), b: frame("dj", "rightIndexPad"),
        coordinate: { body: "deck", of: "crossfader" },
        values: [{ when: 0.45, value: 0.024 }, { when: 0.2, value: 0.01 }, { when: 0.94, value: 0.028 }],
      }),
      pulse("dj", START, 0.62, 4),
    ],
    end: mark("mix/end", 0.3),
    events: [
      { id: "scratch/contact", label: "Touch platter" },
      { id: "scratch/value1", label: "Reverse the jog" },
      { id: "mix/value1", label: "Pull the fader back" },
      { id: "mix/value2", label: "Finish the blend" },
    ],
    checks: ["Check the hand follows the rim on each reversal.", "Watch fingertip motion against the crossfader cap."],
    camera: { eye: { x: 0.9, y: 2.25, z: 1.95 }, target: { x: 0, y: 1.12, z: 0.32 } },
  };
}
