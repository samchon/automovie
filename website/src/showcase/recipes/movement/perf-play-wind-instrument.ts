import { AutoMovieArchetypeWindInstrument } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionHandling } from "@automovie/motions";

import { FREE, START, frame, mark, place, stand, type ISceneRecipe } from "../../catalog/stage";
import { pulse, take, voice } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  return {
    actors: [{ id: "player", x: 0, z: 0, facing: 0 }],
    props: [{
      model: AutoMovieArchetypeWindInstrument.create({
        id: "flute", kind: "flute", ...AutoMovieArchetypeWindInstrument.REFERENCE.flute,
      }, seed),
      start: place(0.2, 1, 0.36),
    }],
    statements: [
      stand("player"),
      take("player", "left", "flute", "leftKeyRow"),
      take("player", "right", "flute", "rightKeyRow"),
      AutoMovieMotionContact.rest({
        id: "lift", from: START, arrives: 0.93, lasts: null, stance: FREE,
        a: frame("flute", "embouchure"), b: frame("player", "mouth"),
      }),
      AutoMovieMotionHandling.play({
        id: "keys", from: mark("lift/contact"), stance: FREE, supports: [],
        voices: [
          voice("upper", frame("player", "leftIndexPad"), "flute",
            ["leftKey1", 0.32, 0.76], ["leftKey1", 0.26, 0.74]),
          voice("lower", frame("player", "rightMiddlePad"), "flute",
            ["rightKey2", 0.48, 0.34], ["rightKey2", 0.36, 0.44]),
          voice("ring", frame("player", "rightRingPad"), "flute", ["rightKey3", 1.43, 0.63]),
        ],
      }),
      pulse("player", mark("lift/contact"), 2.1, 1),
    ],
    end: mark("keys/end", 0.4),
    events: [
      { id: "lift/contact", label: "Embouchure in place" },
      { id: "keys/way/upper/contact0", label: "Left index down" },
      { id: "keys/way/ring/contact0", label: "Right ring finger down" },
      { id: "keys/end", label: "Release the keys" },
    ],
    checks: ["Watch lip alignment during the breathing motion.", "Inspect fingers for accidental neighbouring key contacts."],
    camera: { eye: { x: -1.25, y: 1.55, z: 2.06 }, target: { x: -0.08, y: 1.28, z: 0.15 } },
  };
}
