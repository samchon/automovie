import { AutoMovieArchetypeUprightPiano } from "@automovie/archetypes";
import { AutoMovieMotionContact, AutoMovieMotionHandling, AutoMovieMotionSeat } from "@automovie/motions";

import { FLOOR, FREE, type ISceneRecipe, START, frame, mark, place } from "../../catalog/stage";
import { PAN, chair } from "./equipment";
import { pulse, voice } from "./performance";

export function recipe(seed: number): ISceneRecipe {
  const play = mark("sit/sits", 0.3);
  return {
    actors: [{ id: "pianist", x: 0, z: 0, facing: 0 }],
    props: [
      chair(seed),
      {
        model: AutoMovieArchetypeUprightPiano.create({ id: "piano", ...AutoMovieArchetypeUprightPiano.REFERENCE }, seed),
        fixed: true, start: place(0, 0, 0.78, 180),
      },
    ],
    statements: [
      AutoMovieMotionSeat.sit({ id: "sit", from: START, body: "pianist", on: PAN, until: play }),
      AutoMovieMotionContact.bear({
        id: "sitAtKeys", from: play, pose: FREE, lasts: null, balanced: ["pianist"],
        ends: [
          { a: PAN, b: frame("pianist", "seat") },
          { a: { type: "offset", from: FLOOR, by: place(0.1, 0, 0.04).place }, b: frame("pianist", "leftSole") },
        ],
      }),
      AutoMovieMotionHandling.play({
        id: "keys", from: play, stance: FREE, supports: [],
        voices: [
          voice("bass", frame("pianist", "leftMiddlePad"), "piano",
            ["key32", 0.65, 0.41], ["key36", 0.29, 0.32], ["key35", 0.4, 0.55]),
          voice("treble", frame("pianist", "rightIndexPad"), "piano",
            ["key54", 0.84, 0.22], ["key55", 0.22, 0.25], ["key51", 0.23, 0.18], ["key53", 0.32, 0.47]),
        ],
      }),
      AutoMovieMotionContact.drive({
        id: "pedal", from: play, arrives: 0.58, stance: FREE, lasts: null,
        a: frame("piano", "damperPedal"), b: frame("pianist", "rightToePads"),
        coordinate: { body: "piano", of: "damperPedalHinge" }, pace: { type: "eased" },
        values: [{ when: 0.18, value: 6 }, { when: 1.78, value: 6 }, { when: 0.21, value: 0 }],
      }),
      pulse("pianist", play, 1.35, 2),
    ],
    end: mark("pedal/value2", 0.35),
    events: [
      { id: "keys/way/bass/contact0", label: "Left hand enters" },
      { id: "pedal/value0", label: "Pedal down" },
      { id: "keys/way/treble/contact2", label: "Right hand crosses" },
      { id: "pedal/value2", label: "Pedal released" },
    ],
    checks: ["Inspect finger clearance above adjacent keys.", "Watch the right toe follow the pedal while the left foot stays planted."],
    camera: { eye: { x: 2.05, y: 1.68, z: -1.75 }, target: { x: 0, y: 0.85, z: 0.06 } },
  };
}
