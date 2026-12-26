import { AutoMovieArchetypeGuitar } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionHandling, AutoMovieMotionSeat } from "@automovie/motions";

import { FREE, type ISceneRecipe, START, frame, mark } from "../../catalog/stage";
import { PAN, chair } from "./equipment";
import { pulse, voice } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  const play = mark("sit/sits", 0.2);
  const quarter = Math.sqrt(0.5);
  return {
    actors: [{ id: "player", x: 0, z: 0, facing: 0 }],
    props: [
      chair(seed),
      {
        model: AutoMovieArchetypeGuitar.create({ id: "guitar", ...AutoMovieArchetypeGuitar.REFERENCE }, seed),
        start: { in: { type: "world" }, place: {
          position: { x: 0.05, y: 1.17, z: 0.36 }, rotation: { x: quarter, y: 0, z: 0, w: quarter },
        } },
      },
    ],
    statements: [
      AutoMovieMotionSeat.sit({ id: "sit", from: START, body: "player", on: PAN }),
      AutoMovieMotionContact.bear({
        id: "support", from: START, pose: FREE, lasts: null, balanced: [],
        ends: [{ a: frame("guitar", "neck"), b: frame("player", "leftPalm") }],
      }),
      AutoMovieMotionContact.rest({
        id: "lap", from: START, arrives: play, lasts: null, stance: FREE,
        a: frame("player", "rightThighFront"), b: frame("guitar", "lap"),
      }),
      AutoMovieMotionHandling.play({
        id: "strum", from: play, stance: FREE, supports: [],
        voices: [
          voice("stops", frame("player", "leftIndexPad"), "guitar",
            ["string3Fret2", 0.32, 0.85], ["string4Fret3", 0.28, 1.05]),
          voice("brush", frame("player", "rightIndexPad"), "guitar",
            ["string6", 0.5, 0.04], ["string4", 0.09, 0.04], ["string2", 0.09, 0.04],
            ["string1", 0.13, 0.04], ["string3", 0.09, 0.04], ["string5", 0.09, 0.04],
            ["string6", 0.38, 0.04], ["string3", 0.12, 0.04], ["string1", 0.12, 0.04]),
        ],
      }),
      pulse("player", play, 1.2, 2),
    ],
    end: mark("strum/end", 0.4),
    events: [
      { id: "lap/contact", label: "Waist settles on the thigh" },
      { id: "strum/way/brush/contact0", label: "Downstroke" },
      { id: "strum/way/brush/contact3", label: "Return stroke" },
      { id: "strum/way/stops/contact1", label: "Fretting hand shifts" },
    ],
    checks: ["Inspect the neck grip and thigh contact.", "Check that the right hand crosses the strings in both directions."],
    camera: { eye: { x: 0.72, y: 1.38, z: 2.4 }, target: { x: 0.06, y: 0.9, z: 0 } },
  };
}
